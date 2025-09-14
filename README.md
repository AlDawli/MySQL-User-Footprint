# MySQL-User-Footprint
A compact cybersecurity tool that builds per-user activity fingerprints (timeline + capabilities) across systems and specifically for MySQL: profile accounts, record connections/queries/privilege changes, detect anomalies (new/privileged accounts, suspicious queries or logins), and produce forensic artifacts and alerts.

Primary use-cases
Detect suspicious MySQL account creation/privilege escalation.
Detect credential reuse / unusual login locations/brute-force.
Forensic timeline: who ran what queries, when, from where.
Baseline normal user behaviour and alert on deviations.
Assist incident response with a per-user “footprint” (sessions, hosts, queries, grants).

Data sources to collect
System-wide OS auth logs (auth.log, /var/log/secure)
SSH login records Webapp auth logs, app logs
SIEM (if present), netflow
MySQL-specific
mysql. user, mysql.db, MySQL.tables_priv (accounts + privileges)
General log / Audit log plugin (MariaDB/MySQL Enterprise audit, or audit_log plugin)
performance_schema & information_schema (current sessions, connection history)
Binary logs/relay logs (for DDL/DML history)
Slow query log & general log (queries run)
Processlist snapshots
OS-level connection source IPs (netstat / connection tracking)
Backup/dump metadata (who ran mysqldump)
File-system (check for files created by SELECT ... INTO OUTFILE)

