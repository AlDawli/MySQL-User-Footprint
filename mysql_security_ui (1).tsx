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
              <button className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                <Download className="h-4 w-4" />
                <span>Export Report</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Activity },
              { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
              { id: 'users', label: 'User Profiles', icon: Users },
              { id: 'timeline', label: 'Timeline', icon: Clock },
              { id: 'investigation', label: 'Investigation', icon: Search }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 py-4 border-b-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Users</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.totalUsers}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <Shield className="h-8 w-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Privileged Users</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.privilegedUsers}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <Server className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Active Connections</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.activeConnections}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <AlertTriangle className="h-8 w-8 text-red-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Recent Alerts</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.recentAlerts}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex items-center">
                  <Eye className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Suspicious Queries</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.suspiciousQueries}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Alerts Section */}
            <div className="bg-white rounded-lg shadow-sm">
              <div className="px-6 py-4 border-b">
                <h2 className="text-lg font-semibold text-gray-900">Recent Security Alerts</h2>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {recentAlerts.slice(0, 3).map((alert) => (
                    <div key={alert.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                      <AlertTriangle className={`h-5 w-5 mt-0.5 ${alert.severity === 'critical' ? 'text-red-500' : alert.severity === 'high' ? 'text-orange-500' : 'text-yellow-500'}`} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-gray-900">{alert.type}</p>
                          <span className={`px-2 py-1 text-xs rounded-full ${getSeverityColor(alert.severity)}`}>
                            {alert.severity.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{alert.description}</p>
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                          <span>User: {alert.user}</span>
                          <span>Host: {alert.host}</span>
                          <span>{new Date(alert.timestamp).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Security Alerts</h2>
              <div className="flex space-x-4">
                <select 
                  value={alertFilter} 
                  onChange={(e) => setAlertFilter(e.target.value)}
                  className="border rounded-md px-3 py-2"
                >
                  <option value="all">All Severities</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                </select>
                <button className="flex items-center space-x-2 bg-white border rounded-md px-4 py-2 hover:bg-gray-50">
                  <Filter className="h-4 w-4" />
                  <span>Filter</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alert</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Host</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentAlerts.map((alert) => (
                    <tr key={alert.id}>
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-gray-900">{alert.type}</div>
                          <div className="text-sm text-gray-500">{alert.description}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${getSeverityColor(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{alert.user}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{alert.host}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(alert.timestamp).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <button className="text-blue-600 hover:text-blue-900 text-sm">Investigate</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* User Profiles Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">User Profiles</h2>
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search users..."
                  className="pl-10 pr-4 py-2 border rounded-md"
                />
              </div>
            </div>

            <div className="grid gap-6">
              {userProfiles.map((user) => (
                <div key={user.id} className="bg-white rounded-lg shadow-sm p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold text-gray-900">{user.username}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${getRiskColor(user.riskScore)}`}>
                          Risk: {user.riskScore}
                        </span>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Known Hosts</p>
                          <p className="font-medium">{user.hosts.join(', ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Privileges</p>
                          <p className="font-medium">{user.privileges.join(', ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Connections</p>
                          <p className="font-medium">{user.connectionCount.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Last Seen</p>
                          <p className="font-medium">{new Date(user.lastSeen).toLocaleString()}</p>
                        </div>
                      </div>

                      {user.suspiciousActivity > 0 && (
                        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                          <p className="text-sm text-yellow-800">
                            <AlertTriangle className="h-4 w-4 inline mr-1" />
                            {user.suspiciousActivity} suspicious activities detected
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <button 
                      onClick={() => setSelectedUser(user)}
                      className="ml-4 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                    >
                      View Timeline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timeline Tab */}
        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Activity Timeline</h2>
              <div className="flex space-x-4">
                <select className="border rounded-md px-3 py-2">
                  <option>All Users</option>
                  <option>admin_user</option>
                  <option>app_user</option>
                  <option>backup_user</option>
                </select>
                <select className="border rounded-md px-3 py-2">
                  <option>All Event Types</option>
                  <option>GRANT</option>
                  <option>CREATE USER</option>
                  <option>SELECT</option>
                  <option>INSERT</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6">
                <div className="space-y-4">
                  {timelineEvents.map((event) => (
                    <div key={event.id} className="border-l-4 border-gray-200 pl-6 pb-6 relative">
                      <div className={`absolute -left-2 w-4 h-4 rounded-full ${
                        event.riskLevel === 'critical' ? 'bg-red-500' : 
                        event.riskLevel === 'high' ? 'bg-orange-500' : 'bg-yellow-500'
                      }`}></div>
                      
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <span className="font-semibold text-gray-900">{event.eventType}</span>
                            <span className="text-sm text-gray-500">{event.user}@{event.host}</span>
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              event.riskLevel === 'critical' ? 'bg-red-100 text-red-800' :
                              event.riskLevel === 'high' ? 'bg-orange-100 text-orange-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {event.riskLevel}
                            </span>
                          </div>
                          
                          <div className="mt-2 p-3 bg-gray-50 rounded-md font-mono text-sm">
                            {event.query}
                          </div>
                          
                          <p className="text-xs text-gray-500 mt-2">
                            {new Date(event.timestamp).toLocaleString()}
                          </p>
                        </div>
                        
                        <button className="ml-4 text-blue-600 hover:text-blue-900 text-sm">
                          Investigate
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Investigation Tab */}
        {activeTab === 'investigation' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Investigation Tools</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Search Panel */}
              <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Query Builder</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Search Query</label>
                    <textarea 
                      className="w-full border rounded-md p-3 font-mono text-sm"
                      rows={4}
                      placeholder="SELECT * FROM events WHERE user = 'admin_user' AND timestamp > '2024-01-15'"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
                      <select className="w-full border rounded-md px-3 py-2">
                        <option>Last 1 Hour</option>
                        <option>Last 24 Hours</option>
                        <option>Last 7 Days</option>
                        <option>Custom Range</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Event Type</label>
                      <select className="w-full border rounded-md px-3 py-2">
                        <option>All Events</option>
                        <option>User Management</option>
                        <option>Data Access</option>
                        <option>Privilege Changes</option>
                      </select>
                    </div>
                  </div>
                  
                  <button className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700">
                    Run Investigation
                  </button>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                
                <div className="space-y-3">
                  <button className="w-full text-left p-3 border rounded-md hover:bg-gray-50">
                    <div className="font-medium">Export Forensic Timeline</div>
                    <div className="text-sm text-gray-500">Generate detailed activity report</div>
                  </button>
                  
                  <button className="w-full text-left p-3 border rounded-md hover:bg-gray-50">
                    <div className="font-medium">User Risk Assessment</div>
                    <div className="text-sm text-gray-500">Analyze user behavior patterns</div>
                  </button>
                  
                  <button className="w-full text-left p-3 border rounded-md hover:bg-gray-50">
                    <div className="font-medium">Privilege Audit</div>
                    <div className="text-sm text-gray-500">Review all user permissions</div>
                  </button>
                  
                  <button className="w-full text-left p-3 border rounded-md hover:bg-gray-50">
                    <div className="font-medium">Connection Analysis</div>
                    <div className="text-sm text-gray-500">Track host/IP relationships</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default MySQLSecurityMonitor;