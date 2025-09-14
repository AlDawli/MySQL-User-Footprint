import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Users, 
  Activity, 
  AlertTriangle, 
  Eye, 
  Clock, 
  Server,
  Database,
  Search,
  Filter,
  Download,
  ChevronDown,
  ChevronRight
} from 'lucide-react';

const MySQLSecurityMonitor = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedUser, setSelectedUser] = useState(null);
  const [timeRange, setTimeRange] = useState('24h');
  const [alertFilter, setAlertFilter] = useState('all');

  // Mock data - in real implementation, this would come from API
  const dashboardStats = {
    totalUsers: 47,
    privilegedUsers: 12,
    activeConnections: 23,
    recentAlerts: 5,
    suspiciousQueries: 8
  };

  const recentAlerts = [
    {
      id: 1,
      timestamp: '2024-01-15T14:30:45Z',
      severity: 'critical',
      type: 'Privileged User Creation',
      user: 'admin_user',
      host: '192.168.1.50',
      description: 'User created with SUPER privileges'
    },
    {
      id: 2,
      timestamp: '2024-01-15T14:25:12Z',
      severity: 'high',
      type: 'Suspicious Query',
      user: 'app_user',
      host: '10.0.1.25',
      description: 'SELECT * FROM mysql.user detected'
    },
    {
      id: 3,
      timestamp: '2024-01-15T14:20:33Z',
      severity: 'medium',
      type: 'New Host Login',
      user: 'backup_user',
      host: '172.16.0.100',
      description: 'First connection from unknown host'
    }
  ];

  const userProfiles = [
    {
      id: 1,
      username: 'admin_user',
      hosts: ['localhost', '192.168.1.50'],
      privileges: ['SUPER', 'CREATE USER', 'GRANT OPTION'],
      lastSeen: '2024-01-15T14:30:45Z',
      connectionCount: 156,
      suspiciousActivity: 3,
      riskScore: 85
    },
    {
      id: 2,
      username: 'app_user',
      hosts: ['app-server-01', '10.0.1.25'],
      privileges: ['SELECT', 'INSERT', 'UPDATE'],
      lastSeen: '2024-01-15T14:25:12Z',
      connectionCount: 2847,
      suspiciousActivity: 1,
      riskScore: 35
    },
    {
      id: 3,
      username: 'backup_user',
      hosts: ['backup-server', '172.16.0.100'],
      privileges: ['SELECT', 'LOCK TABLES'],
      lastSeen: '2024-01-15T14:20:33Z',
      connectionCount: 45,
      suspiciousActivity: 0,
      riskScore: 25
    }
  ];

  const timelineEvents = [
    {
      id: 1,
      timestamp: '2024-01-15T14:30:45Z',
      user: 'admin_user',
      host: '192.168.1.50',
      eventType: 'GRANT',
      query: 'GRANT ALL PRIVILEGES ON *.* TO new_user@localhost',
      riskLevel: 'critical'
    },
    {
      id: 2,
      timestamp: '2024-01-15T14:25:12Z',
      user: 'app_user',
      host: '10.0.1.25',
      eventType: 'SELECT',
      query: 'SELECT User, Host FROM mysql.user',
      riskLevel: 'high'
    }
  ];

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getRiskColor = (score) => {
    if (score >= 70) return 'text-red-600 bg-red-100';
    if (score >= 40) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">MySQL Security Monitor</h1>
            </div>
            <div className="flex items-center space-x-4">
              <select 
                value={timeRange} 
                onChange={(e) => setTimeRange(e.target.value)}
                className="border rounded-md px-3 py-1.5 text-sm bg-white"
              >
                <option value="1h">Last Hour</option>
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
              <button className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounde