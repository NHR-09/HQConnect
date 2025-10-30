import React, { useState, useEffect } from 'react';

const Dashboard = ({ token, admin, onLogout }) => {
  const [logs, setLogs] = useState([]);
  const [devices, setDevices] = useState([]);
  const [stats, setStats] = useState({});
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000); // Refresh every 3 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    if (activeTab === 'overview') setLoading(true);
    await Promise.all([fetchLogs(), fetchDevices(), fetchStats()]);
    if (activeTab === 'overview') setLoading(false);
  };

  const apiCall = async (endpoint) => {
    const response = await fetch(`http://localhost:3001/admin/${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.ok ? response.json() : [];
  };

  const fetchLogs = async () => {
    try {
      const data = await apiCall('logs');
      setLogs(data);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    }
  };

  const fetchDevices = async () => {
    try {
      const data = await apiCall('devices');
      setDevices(data);
    } catch (error) {
      console.error('Failed to fetch devices:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await apiCall('stats');
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const revokeDevice = async (deviceId) => {
    if (!window.confirm('Revoke this device? This action cannot be undone.')) return;
    
    try {
      const response = await fetch('http://localhost:3001/admin/devices/revoke', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ deviceId }),
      });
      
      if (response.ok) {
        await fetchData();
        alert('Device revoked successfully');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to revoke device');
      }
    } catch (error) {
      alert('Connection failed');
    }
  };

  const TabButton = ({ id, label, active, onClick }) => (
    <button
      onClick={() => onClick(id)}
      style={{
        padding: '12px 24px',
        marginRight: '8px',
        backgroundColor: active ? '#007bff' : '#f8f9fa',
        color: active ? 'white' : '#333',
        border: '1px solid #ddd',
        borderRadius: '4px',
        cursor: 'pointer'
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
      <header style={{ 
        backgroundColor: 'white',
        padding: '20px',
        borderBottom: '1px solid #ddd',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ margin: 0, color: '#333' }}>HQ Connect Admin Panel</h1>
        <div>
          <span style={{ marginRight: '20px', color: '#666' }}>
            {admin?.username || 'Unknown'} ({admin?.role || 'Unknown'})
          </span>
          <button 
            onClick={onLogout}
            style={{
              padding: '8px 16px',
              backgroundColor: '#dc3545',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <div style={{ padding: '20px' }}>
        <nav style={{ marginBottom: '30px' }}>
          <TabButton id="overview" label="Overview" active={activeTab === 'overview'} onClick={setActiveTab} />
          <TabButton id="logs" label="Audit Logs" active={activeTab === 'logs'} onClick={setActiveTab} />
          <TabButton id="devices" label="Device Management" active={activeTab === 'devices'} onClick={setActiveTab} />
        </nav>

        {loading && <div style={{ textAlign: 'center', padding: '20px' }}>Loading...</div>}

        {activeTab === 'overview' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2>Real-time Overview</h2>
              <div style={{ fontSize: '12px', color: '#666' }}>Auto-refresh: 3s</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              {Object.entries(stats).map(([key, value]) => (
                <div key={key} style={{
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '8px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  textAlign: 'center',
                  position: 'relative'
                }}>
                  <div style={{ position: 'absolute', top: '10px', right: '10px', width: '8px', height: '8px', backgroundColor: '#28a745', borderRadius: '50%' }}></div>
                  <h3 style={{ margin: '0 0 10px 0', fontSize: '32px', color: '#007bff' }}>{value}</h3>
                  <p style={{ margin: 0, color: '#666', textTransform: 'capitalize' }}>
                    {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden' }}>
            <div style={{ padding: '20px', margin: 0, borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>Immutable Audit Logs</h2>
              <div style={{ fontSize: '12px', color: '#666' }}>Live updates • {logs.length} entries</div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Timestamp</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Admin</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Action</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>{log.adminId}</td>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        <span style={{
                          padding: '4px 8px',
                          backgroundColor: log.action.includes('REVOKED') ? '#f8d7da' : '#d4edda',
                          color: log.action.includes('REVOKED') ? '#721c24' : '#155724',
                          borderRadius: '4px',
                          fontSize: '12px'
                        }}>
                          {log.action}
                        </span>
                      </td>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee', fontSize: '12px' }}>
                        {JSON.stringify(log.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'devices' && (
          <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden' }}>
            <div style={{ padding: '20px', margin: 0, borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>Device Management</h2>
              <div style={{ fontSize: '12px', color: '#666' }}>Live monitoring • {devices.length} devices</div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>User</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Device</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Activity</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map((device) => (
                    <tr key={device.id}>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>{device.userName}</td>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>{device.deviceName}</td>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          backgroundColor: device.status === 'active' ? '#d4edda' : '#f8d7da',
                          color: device.status === 'active' ? '#155724' : '#721c24',
                          fontSize: '12px'
                        }}>
                          {device.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <div style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: device.isOnline ? '#28a745' : '#6c757d',
                            marginRight: '8px'
                          }}></div>
                          {device.isOnline ? 'Active now' : new Date(device.lastSeen).toLocaleString()}
                        </div>
                      </td>
                      <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                        {admin?.role === 'super-admin' && device.status === 'active' && (
                          <button
                            onClick={() => revokeDevice(device.id)}
                            style={{
                              padding: '6px 12px',
                              backgroundColor: '#dc3545',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px'
                            }}
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;