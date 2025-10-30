import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Alert} from 'react-native';
import {TextInput, Button, Text, Card} from 'react-native-paper';
import {checkDeviceSecurity} from '../utils/security';
import SecurityBanner from '../components/SecurityBanner';
import ApiService from '../services/ApiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoginScreen({navigation}) {
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [availableUsers, setAvailableUsers] = useState([]);

  useEffect(() => {
    checkSecurity();
    checkExistingUser();
    loadAvailableUsers();
  }, []);

  const checkExistingUser = async () => {
    const user = await ApiService.getCurrentUser();
    if (user) {
      navigation.replace('Main');
    }
  };

  const loadAvailableUsers = async () => {
    try {
      const users = await ApiService.getUsers();
      setAvailableUsers(users);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  };

  const checkSecurity = async () => {
    const security = await checkDeviceSecurity();
    if (!security.isSecure) {
      Alert.alert('Security Warning', 'Device may be compromised');
    }
  };

  const handleLogin = async () => {
    if (!displayName.trim()) return;
    
    setLoading(true);
    try {
      const user = availableUsers.find(u => u.displayName === displayName.trim());
      if (user) {
        ApiService.setCurrentUser(user);
        await AsyncStorage.setItem('currentUser', JSON.stringify(user));
        navigation.replace('Main');
      } else {
        Alert.alert('Error', 'User not found');
      }
    } catch (error) {
      Alert.alert('Error', 'Login failed');
    }
    setLoading(false);
  };

  const handleSignUp = async () => {
    if (!displayName.trim()) return;
    
    setLoading(true);
    try {
      await ApiService.createUser(displayName.trim());
      navigation.replace('Main');
    } catch (error) {
      Alert.alert('Error', 'Failed to create user');
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <SecurityBanner />
      <View style={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="headlineMedium" style={styles.title}>SANJAY</Text>
            <Text variant="bodyMedium" style={styles.subtitle}>
              {isLogin ? 'Login with existing name' : 'Create new account'}
            </Text>
            
            {isLogin && availableUsers.length > 0 && (
              <Text variant="bodySmall" style={styles.usersList}>
                Available users: {availableUsers.map(u => u.displayName).join(', ')}
              </Text>
            )}
            
            <TextInput
              label="Display Name"
              value={displayName}
              onChangeText={setDisplayName}
              style={styles.input}
              selectable={false}
            />
            
            <Button 
              mode="contained" 
              onPress={isLogin ? handleLogin : handleSignUp} 
              loading={loading} 
              style={styles.button}
            >
              {isLogin ? 'Login' : 'Create Account'}
            </Button>
            
            <Button 
              mode="text" 
              onPress={() => setIsLogin(!isLogin)}
              style={styles.toggleButton}
            >
              {isLogin ? 'Need new account? Sign Up' : 'Have account? Login'}
            </Button>
          </Card.Content>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f5f5f5'},
  content: {flex: 1, justifyContent: 'center', padding: 16},
  card: {padding: 16},
  title: {textAlign: 'center', marginBottom: 8},
  subtitle: {textAlign: 'center', marginBottom: 16, opacity: 0.7},
  usersList: {textAlign: 'center', marginBottom: 16, fontSize: 12, opacity: 0.6},
  input: {marginBottom: 16},
  button: {marginTop: 16},
  toggleButton: {marginTop: 8},
});