#!/usr/bin/env python3
"""
MySQL Security Event Collector
Collects user accounts, processlist, and log events for security monitoring
"""

import json
import mysql.connector
import subprocess
import datetime
import argparse
import sys
import re
from pathlib import Path
from typing import Dict, List, Any, Optional

class MySQLSecurityCollector:
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.db_config = config['database']
        self.output_format = config.get('output_format', 'json')
        
    def connect_mysql(self) -> mysql.connector.MySQLConnection:
        """Establish MySQL connection"""
        try:
            conn = mysql.connector.connect(**self.db_config)
            return conn
        except mysql.connector.Error as e:
            print(f"MySQL connection failed: {e}", file=sys.stderr)
            sys.exit(1)
    
    def collect_user_accounts(self, conn) -> List[Dict[str, Any]]:
        """Collect all MySQL user accounts and privileges"""
        cursor = conn.cursor(dictionary=True)
        
        # Get basic user info
        cursor.execute("""
            SELECT User, Host, authentication_string, plugin, 
                   password_expired, password_lifetime, account_locked,
                   password_last_changed, Create_user_priv, Super_priv,
                   Grant_priv, Reload_priv, Shutdown_priv, Process_priv,
                   File_priv, References_priv, Index_priv, Alter_priv
            FROM mysql.user
        """)
        users = cursor.fetchall()
        
        # Enhance with detailed grants
        for user in users:
            user_host = f"'{user['User']}'@'{user['Host']}'"
            try:
                cursor.execute(f"SHOW GRANTS FOR {user_host}")
                grants = [row[0] for row in cursor.fetchall()]
                user['grants'] = grants
                
                # Flag high-risk privileges
                user['is_privileged'] = any([
                    user.get('Super_priv') == 'Y',
                    user.get('Create_user_priv') == 'Y',
                    user.get('Grant_priv') == 'Y',
                    user.get('File_priv') == 'Y',
                    any('ALL PRIVILEGES' in grant for grant in grants)
                ])
                
                # Flag insecure accounts
                user['is_insecure'] = (
                    not user.get('authentication_string') or 
                    user.get('plugin') in ['', 'mysql_old_password'] or
                    user.get('password_expired') == 'Y'
                )
                
            except mysql.connector.Error as e:
                user['grants'] = []
                user['grants_error'] = str(e)
        
        cursor.close()
        return users
    
    def collect_processlist(self, conn) -> List[Dict[str, Any]]:
        """Collect current processlist"""
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT Id, User, Host, db, Command, Time, State, Info,
                   TIME_TO_SEC(Time) as duration_seconds
            FROM INFORMATION_SCHEMA.PROCESSLIST 
            WHERE Command != 'Sleep' OR Time > 300
        """)
        
        processes = cursor.fetchall()
        
        # Enhance with risk indicators
        for proc in processes:
            proc['timestamp'] = datetime.datetime.now().isoformat()
            proc['is_suspicious'] = self._is_suspicious_query(proc.get('Info', ''))
            proc['remote_host'] = self._extract_host_ip(proc.get('Host', ''))
            
        cursor.close()
        return processes
    
    def collect_recent_connections(self, conn) -> List[Dict[str, Any]]:
        """Collect recent connection history from performance_schema"""
        cursor = conn.cursor(dictionary=True)
        
        try:
            cursor.execute("""
                SELECT PROCESSLIST_ID, PROCESSLIST_USER, PROCESSLIST_HOST,
                       PROCESSLIST_DB, PROCESSLIST_COMMAND, PROCESSLIST_TIME,
                       CONNECTION_TYPE, PROCESSLIST_INFO
                FROM performance_schema.threads 
                WHERE TYPE = 'FOREGROUND'
                AND PROCESSLIST_TIME IS NOT NULL
                ORDER BY PROCESSLIST_TIME DESC
                LIMIT 1000
            """)
            connections = cursor.fetchall()
            
            for conn_info in connections:
                conn_info['timestamp'] = datetime.datetime.now().isoformat()
                conn_info['remote_host'] = self._extract_host_ip(
                    conn_info.get('PROCESSLIST_HOST', '')
                )
                
        except mysql.connector.Error:
            # performance_schema may not be enabled
            connections = []
            
        cursor.close()
        return connections
    
    def collect_general_log(self, conn) -> List[Dict[str, Any]]:
        """Collect recent general log entries"""
        cursor = conn.cursor(dictionary=True)
        log_entries = []
        
        try:
            # Try to read from mysql.general_log table first
            cursor.execute("""
                SELECT event_time, user_host, thread_id, server_id,
                       command_type, argument
                FROM mysql.general_log 
                WHERE event_time >= NOW() - INTERVAL 1 HOUR
                ORDER BY event_time DESC
                LIMIT 10000
            """)
            
            entries = cursor.fetchall()
            for entry in entries:
                processed_entry = {
                    'timestamp': entry['event_time'].isoformat() if entry['event_time'] else None,
                    'user_host': entry['user_host'],
                    'thread_id': entry['thread_id'],
                    'command_type': entry['command_type'],
                    'query': entry['argument'],
                    'source': 'mysql.general_log',
                    'is_suspicious': self._is_suspicious_query(entry['argument']),
                    'remote_host': self._extract_host_from_userhost(entry['user_host'])
                }
                log_entries.append(processed_entry)
                
        except mysql.connector.Error:
            # Fallback to file-based general log if available
            log_entries.extend(self._parse_general_log_file())
        
        cursor.close()
        return log_entries
    
    def _parse_general_log_file(self) -> List[Dict[str, Any]]:
        """Parse general log from file system"""
        log_entries = []
        log_file = self.config.get('general_log_path', '/var/log/mysql/mysql.log')
        
        try:
            # Read last 1000 lines
            result = subprocess.run(
                ['tail', '-n', '1000', log_file],
                capture_output=True, text=True, timeout=10
            )
            
            for line in result.stdout.split('\n'):
                if not line.strip():
                    continue
                    
                # Parse MySQL general log format
                # Example: 2024-01-15T10:30:45.123456Z 123 Query SELECT * FROM users
                match = re.match(
                    r'(\S+)\s+(\d+)\s+(\w+)\s+(.*)', line
                )
                
                if match:
                    timestamp_str, thread_id, command, query = match.groups()
                    entry = {
                        'timestamp': timestamp_str,
                        'thread_id': int(thread_id),
                        'command_type': command,
                        'query': query,
                        'source': 'general_log_file',
                        'is_suspicious': self._is_suspicious_query(query)
                    }
                    log_entries.append(entry)
                    
        except (subprocess.TimeoutExpired, FileNotFoundError, PermissionError) as e:
            print(f"Could not read general log file: {e}", file=sys.stderr)
        
        return log_entries
    
    def _is_suspicious_query(self, query: Optional[str]) -> bool:
        """Detect suspicious query patterns"""
        if not query:
            return False
            
        query_lower = query.lower().strip()
        
        suspicious_patterns = [
            # Privilege escalation
            r'\bcreate\s+user\b',
            r'\bgrant\s+.*\bto\b',
            r'\bset\s+password\b',
            r'\balter\s+user\b',
            
            # Data exfiltration
            r'\bselect\s+.*\binto\s+outfile\b',
            r'\bload\s+data\b.*\binfile\b',
            
            # System access
            r'\bselect\s+.*\bload_file\b',
            r'\bunion.*select.*from\s+information_schema\b',
            r'\bunion.*select.*from\s+mysql\b',
            
            # Potential injection
            r'\bunion\s+select\b',
            r'\bor\s+1\s*=\s*1\b',
            r'\band\s+1\s*=\s*1\b',
            
            # Administrative commands from non-admin contexts
            r'\bshow\s+grants\b',
            r'\bselect\s+.*from\s+mysql\.user\b',
        ]
        
        return any(re.search(pattern, query_lower) for pattern in suspicious_patterns)
    
    def _extract_host_ip(self, host_port: str) -> str:
        """Extract IP address from host:port format"""
        if ':' in host_port:
            return host_port.split(':')[0]
        return host_port
    
    def _extract_host_from_userhost(self, user_host: str) -> str:
        """Extract host from user[host] format"""
        if '[' in user_host and ']' in user_host:
            start = user_host.find('[') + 1
            end = user_host.find(']')
            return user_host[start:end]
        return ''
    
    def collect_all(self) -> Dict[str, Any]:
        """Collect all security events"""
        conn = self.connect_mysql()
        
        try:
            data = {
                'timestamp': datetime.datetime.now().isoformat(),
                'hostname': subprocess.run(['hostname'], capture_output=True, text=True).stdout.strip(),
                'mysql_version': self._get_mysql_version(conn),
                'users': self.collect_user_accounts(conn),
                'processlist': self.collect_processlist(conn),
                'recent_connections': self.collect_recent_connections(conn),
                'general_log': self.collect_general_log(conn),
                'summary': self._generate_summary()
            }
            
        finally:
            conn.close()
            
        return data
    
    def _get_mysql_version(self, conn) -> str:
        """Get MySQL version"""
        cursor = conn.cursor()
        cursor.execute("SELECT VERSION()")
        version = cursor.fetchone()[0]
        cursor.close()
        return version
    
    def _generate_summary(self) -> Dict[str, Any]:
        """Generate summary statistics"""
        # This would be populated with actual counts during collection
        return {
            'total_users': 0,
            'privileged_users': 0,
            'insecure_accounts': 0,
            'active_connections': 0,
            'suspicious_queries': 0
        }
    
    def output_data(self, data: Dict[str, Any]) -> None:
        """Output collected data in specified format"""
        if self.output_format == 'json':
            print(json.dumps(data, indent=2, default=str))
        elif self.output_format == 'jsonl':
            # Output each event type as separate JSONL lines for log ingestion
            for event_type, events in data.items():
                if isinstance(events, list):
                    for event in events:
                        event['event_type'] = event_type
                        event['collection_timestamp'] = data['timestamp']
                        event['hostname'] = data['hostname']
                        print(json.dumps(event, default=str))

def main():
    parser = argparse.ArgumentParser(description='MySQL Security Event Collector')
    parser.add_argument('--config', required=True, help='Configuration file path')
    parser.add_argument('--format', choices=['json', 'jsonl'], default='json',
                       help='Output format')
    
    args = parser.parse_args()
    
    # Load configuration
    try:
        with open(args.config, 'r') as f:
            config = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError) as e:
        print(f"Config file error: {e}", file=sys.stderr)
        sys.exit(1)
    
    config['output_format'] = args.format
    
    # Run collector
    collector = MySQLSecurityCollector(config)
    data = collector.collect_all()
    collector.output_data(data)

if __name__ == '__main__':
    main()

# Example configuration file (config.json):
"""
{
  "database": {
    "host": "localhost",
    "port": 3306,
    "user": "monitor_user",
    "password": "secure_password",
    "database": "mysql",
    "autocommit": true
  },
  "general_log_path": "/var/log/mysql/mysql.log",
  "output_format": "jsonl"
}
"""