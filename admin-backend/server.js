const express = require('express');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'hq-admin-secret-2024';
const ADMIN_DB_PATH = path.join(__dirname, 'admin-db.json');
const MAIN_API_URL = 'http://localhost:3000';

app.use(cors());
app.use(express.json());

// Database helpers
const readAdminDB = () => JSON.parse(fs.readFileSync(ADMIN_DB_PATH, 'utf8'));
const writeAdminDB = (data) => fs.writeFileSync(ADMIN_DB_PATH, JSON.stringify(data, null, 2));

// Fetch main app data
const fetchMainAppData = async (endpoint) => {
  try {
    console.log(`Fetching from: ${MAIN_API_URL}/${endpoint}`);
    const response = await axios.get(`${MAIN_API_URL}/${endpoint}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch ${endpoint} from ${MAIN_API_URL}:`, error.message);
    console.error('Make sure main app is running on port 3000');
    return [];
  }
};

// Auth middleware
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied' });
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// Role-based access control
const requireRole = (roles) => (req, res, next) => {
  if (!roles.includes(req.admin.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  next();
};

// Immutable audit logging
const logAction = (adminId, action, details = {}) => {
  const db = readAdminDB();
  const logEntry = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    adminId,
    action,
    details
  };
  db.audit_logs.push(logEntry);
  writeAdminDB(db);
};

// Admin login
app.post('/admin/login', async (req, res) => {
  const { username, password } = req.body;
  const db = readAdminDB();
  
  const admin = db.admins.find(a => a.username === username);
  if (!admin || password !== 'admin123') {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  const token = jwt.sign(
    { id: admin.id, username: admin.username, role: admin.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  
  logAction(admin.id, 'ADMIN_LOGIN', { username });
  res.json({ token, admin: { id: admin.id, username: admin.username, role: admin.role } });
});

// Get audit logs (auditor+ access)
app.get('/admin/logs', authenticateToken, requireRole(['auditor', 'super-admin']), (req, res) => {
  const db = readAdminDB();
  res.json(db.audit_logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
});

// Get live users from main app (auditor+ access)
app.get('/admin/devices', authenticateToken, requireRole(['auditor', 'super-admin']), async (req, res) => {
  const mainUsers = await fetchMainAppData('users');
  const messages = await fetchMainAppData('messages');
  const db = readAdminDB();
  
  const liveDevices = mainUsers.map(user => {
    const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
    const recentMessages = messages.filter(m => m.senderId === user.id && m.timestamp > fiveMinutesAgo);
    const lastMessage = messages.filter(m => m.senderId === user.id).sort((a, b) => b.timestamp - a.timestamp)[0];
    const isRevoked = db.revoked_users && db.revoked_users.some(r => r.id === user.id);
    
    return {
      id: `device-${user.id}`,
      userId: user.id,
      userName: user.displayName,
      deviceName: `${user.displayName}'s Device`,
      status: isRevoked ? 'revoked' : 'active',
      isOnline: recentMessages.length > 0,
      lastSeen: lastMessage ? new Date(lastMessage.timestamp).toISOString() : new Date().toISOString(),
      messageCount: messages.filter(m => m.senderId === user.id).length
    };
  });
  
  res.json(liveDevices);
});

// Check if user is revoked (public endpoint for main app)
app.get('/admin/revoked-check/:userId', (req, res) => {
  const db = readAdminDB();
  const isRevoked = db.revoked_users && db.revoked_users.some(r => r.id === req.params.userId);
  res.json({ isRevoked });
});

// Revoke user access (super-admin only)
app.post('/admin/devices/revoke', authenticateToken, requireRole(['super-admin']), async (req, res) => {
  const { deviceId } = req.body;
  const userId = deviceId.replace('device-', '');
  
  const mainUsers = await fetchMainAppData('users');
  const user = mainUsers.find(u => u.id === userId);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const db = readAdminDB();
  if (!db.revoked_users) db.revoked_users = [];
  
  if (!db.revoked_users.some(r => r.id === userId)) {
    db.revoked_users.push({
      id: userId,
      displayName: user.displayName,
      revokedAt: new Date().toISOString(),
      revokedBy: req.admin.id
    });
    writeAdminDB(db);
    
    // Delete user from main database
    try {
      await axios.delete(`${MAIN_API_URL}/users/${userId}`);
    } catch (error) {
      console.error('Failed to delete user from main app:', error.message);
    }
  }
  
  logAction(req.admin.id, 'USER_ACCESS_REVOKED', { 
    userId,
    userName: user.displayName
  });
  
  res.json({ message: 'User access revoked successfully' });
});

// Get main app statistics (auditor+ access)
app.get('/admin/stats', authenticateToken, requireRole(['auditor', 'super-admin']), async (req, res) => {
  const users = await fetchMainAppData('users');
  const messages = await fetchMainAppData('messages');
  const db = readAdminDB();
  
  const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
  const recentMessages = messages.filter(m => m.timestamp > fiveMinutesAgo);
  const onlineUsers = new Set(recentMessages.map(m => m.senderId)).size;
  const revokedUsers = db.revoked_users ? db.revoked_users.length : 0;
  
  res.json({
    totalUsers: users.length,
    onlineUsers,
    totalMessages: messages.length,
    recentMessages: recentMessages.length,
    revokedUsers,
    lastUpdate: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`HQ Connect Admin API running on port ${PORT}`);
  console.log(`Main app API expected on port 3000`);
});