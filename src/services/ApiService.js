import 'react-native-get-random-values';
import uuid from 'react-native-uuid';
import CryptoJS from 'crypto-js';
import {Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';

class ApiService {
  constructor() {
    this.baseUrl = this.getBaseUrl();
    this.currentUser = null;
    this.encryptionKey = 'HQConnect-E2EE-Key-2024';
    this.pollingInterval = null;
    this.messageListeners = [];
    this.initializeUser();
  }

  getBaseUrl() {
    // Always use your computer's IP for physical device
    return 'http://10.31.191.250:3000';
  }

  async initializeUser() {
    try {
      const userData = await AsyncStorage.getItem('currentUser');
      if (userData) {
        this.currentUser = JSON.parse(userData);
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
    }
  }

  async createUser(displayName) {
    try {
      console.log('Creating user with baseUrl:', this.baseUrl);
      
      // Check if user already exists with this display name
      const existingUsers = await this.getUsers();
      const existingUser = existingUsers.find(u => u.displayName === displayName);
      
      if (existingUser) {
        throw new Error('User already exists. Please login instead.');
      }
      
      // Create new user
      const userId = uuid.v4();
      const user = { id: userId, displayName };
      
      console.log('Sending POST request to:', `${this.baseUrl}/users`);
      const response = await fetch(`${this.baseUrl}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
      });
      
      console.log('Response status:', response.status);
      
      if (response.ok) {
        this.currentUser = user;
        await AsyncStorage.setItem('currentUser', JSON.stringify(user));
        return user;
      }
      throw new Error(`Server error: ${response.status}`);
    } catch (error) {
      console.error('Create user error:', error);
      throw error;
    }
  }

  async updateProfile(displayName) {
    if (!this.currentUser) throw new Error('No current user');
    
    const response = await fetch(`${this.baseUrl}/users/${this.currentUser.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName }),
    });
    
    if (response.ok) {
      this.currentUser.displayName = displayName;
      return this.currentUser;
    }
    throw new Error('Failed to update profile');
  }

  async getUsers() {
    try {
      console.log('Fetching users from:', `${this.baseUrl}/users`);
      const response = await fetch(`${this.baseUrl}/users`);
      console.log('Users response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const users = await response.json();
      console.log('Fetched users count:', users.length);
      return users;
    } catch (error) {
      console.error('Get users error:', error);
      throw error;
    }
  }

  async getOtherUsers() {
    const users = await this.getUsers();
    return users.filter(user => user.id !== this.currentUser?.id);
  }

  encryptMessage(message) {
    return CryptoJS.AES.encrypt(message, this.encryptionKey).toString();
  }

  decryptMessage(encryptedMessage) {
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedMessage, this.encryptionKey);
      return bytes.toString(CryptoJS.enc.Utf8);
    } catch {
      return '[Decryption Failed]';
    }
  }

  async sendMessage(receiverId, message) {
    const encryptedPayload = this.encryptMessage(message);
    const messageData = {
      id: uuid.v4(),
      senderId: this.currentUser.id,
      receiverId,
      encryptedPayload,
      timestamp: Date.now(),
    };

    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messageData),
    });

    if (response.status === 403) {
      this.handleRevocation();
      throw new Error('User access revoked');
    }
    
    if (!response.ok) throw new Error('Failed to send message');
  }

  async getMessages(otherUserId) {
    const response = await fetch(`${this.baseUrl}/messages`);
    const allMessages = await response.json();
    
    return allMessages
      .filter(msg => 
        (msg.senderId === this.currentUser.id && msg.receiverId === otherUserId) ||
        (msg.senderId === otherUserId && msg.receiverId === this.currentUser.id)
      )
      .map(msg => ({
        ...msg,
        decryptedMessage: this.decryptMessage(msg.encryptedPayload),
        isMe: msg.senderId === this.currentUser.id,
      }))
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  async checkRevokedStatus() {
    if (!this.currentUser) return false;
    try {
      const response = await fetch(`http://localhost:3001/admin/revoked-check/${this.currentUser.id}`);
      const data = await response.json();
      return data.isRevoked;
    } catch (error) {
      return false;
    }
  }

  startPolling(otherUserId, callback) {
    this.stopPolling();
    this.pollingInterval = setInterval(async () => {
      try {
        // Check if user is revoked
        const isRevoked = await this.checkRevokedStatus();
        if (isRevoked) {
          this.handleRevocation();
          return;
        }
        
        const messages = await this.getMessages(otherUserId);
        callback(messages);
      } catch (error) {
        console.error('Polling error:', error);
        if (error.message.includes('403') || error.message.includes('revoked')) {
          this.handleRevocation();
        }
      }
    }, 2000);
  }

  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  setCurrentUser(user) {
    this.currentUser = user;
  }

  async handleRevocation() {
    this.stopPolling();
    this.currentUser = null;
    await AsyncStorage.removeItem('currentUser');
    await AsyncStorage.removeItem('contacts');
    
    // Navigate to login screen
    if (global.navigation) {
      global.navigation.replace('Login');
    }
  }

  async logout() {
    this.stopPolling();
    this.currentUser = null;
    await AsyncStorage.removeItem('currentUser');
  }

  async getCurrentUser() {
    if (!this.currentUser) {
      await this.initializeUser();
    }
    return this.currentUser;
  }

  async getUserById(userId) {
    try {
      const response = await fetch(`${this.baseUrl}/users/${userId}`);
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  async addContact(user) {
    const contacts = await this.getContacts();
    if (!contacts.find(c => c.id === user.id)) {
      contacts.push(user);
      await AsyncStorage.setItem('contacts', JSON.stringify(contacts));
    }
  }

  async getContacts() {
    try {
      const contacts = await AsyncStorage.getItem('contacts');
      return contacts ? JSON.parse(contacts) : [];
    } catch (error) {
      return [];
    }
  }

  async removeContact(userId) {
    const contacts = await this.getContacts();
    const filtered = contacts.filter(c => c.id !== userId);
    await AsyncStorage.setItem('contacts', JSON.stringify(filtered));
  }
}

export default new ApiService();