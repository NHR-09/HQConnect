const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'db.json');
const ADMIN_API_URL = 'http://localhost:3001';

app.use(cors());
app.use(express.json());

const readDB = () => JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const writeDB = (data) => fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));

// Check if user is revoked
const checkRevokedStatus = async (userId) => {
  try {
    const response = await axios.get(`${ADMIN_API_URL}/admin/revoked-check/${userId}`);
    return response.data.isRevoked;
  } catch (error) {
    return false;
  }
};

// Get users
app.get('/users', (req, res) => {
  const db = readDB();
  res.json(db.users);
});

// Get user by ID
app.get('/users/:id', async (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.params.id);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const isRevoked = await checkRevokedStatus(user.id);
  if (isRevoked) return res.status(403).json({ error: 'User access revoked' });
  
  res.json(user);
});

// Create user
app.post('/users', async (req, res) => {
  const db = readDB();
  const newUser = req.body;
  
  const isRevoked = await checkRevokedStatus(newUser.id);
  if (isRevoked) return res.status(403).json({ error: 'User access revoked' });
  
  db.users.push(newUser);
  writeDB(db);
  res.status(201).json(newUser);
});

// Update user
app.patch('/users/:id', async (req, res) => {
  const db = readDB();
  const userIndex = db.users.findIndex(u => u.id === req.params.id);
  
  if (userIndex === -1) return res.status(404).json({ error: 'User not found' });
  
  const isRevoked = await checkRevokedStatus(req.params.id);
  if (isRevoked) return res.status(403).json({ error: 'User access revoked' });
  
  db.users[userIndex] = { ...db.users[userIndex], ...req.body };
  writeDB(db);
  res.json(db.users[userIndex]);
});

// Delete user (when revoked)
app.delete('/users/:id', (req, res) => {
  const db = readDB();
  db.users = db.users.filter(u => u.id !== req.params.id);
  db.messages = db.messages.filter(m => m.senderId !== req.params.id && m.receiverId !== req.params.id);
  writeDB(db);
  res.json({ message: 'User deleted' });
});

// Get messages
app.get('/messages', async (req, res) => {
  const db = readDB();
  res.json(db.messages);
});

// Send message
app.post('/messages', async (req, res) => {
  const db = readDB();
  const message = req.body;
  
  const isRevoked = await checkRevokedStatus(message.senderId);
  if (isRevoked) return res.status(403).json({ error: 'User access revoked' });
  
  db.messages.push(message);
  writeDB(db);
  res.status(201).json(message);
});

app.listen(PORT, () => {
  console.log(`HQ Connect API running on port ${PORT}`);
});