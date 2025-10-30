import React, {useState, useEffect} from 'react';
import {View, StyleSheet, Alert} from 'react-native';
import {List, Switch, Button, Text, Card, TextInput, Dialog, Portal} from 'react-native-paper';
import {checkDeviceSecurity} from '../utils/security';
import SecurityBanner from '../components/SecurityBanner';
import ApiService from '../services/ApiService';

export default function ProfileScreen({navigation}) {
  const [securityEnabled, setSecurityEnabled] = useState(true);
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [showNameDialog, setShowNameDialog] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [currentUser, setCurrentUser] = useState(ApiService.currentUser);

  useEffect(() => {
    checkDevice();
    setCurrentUser(ApiService.currentUser);
  }, []);

  const checkDevice = async () => {
    const status = await checkDeviceSecurity();
    setDeviceStatus(status);
  };

  const updateDisplayName = async () => {
    if (newDisplayName.trim()) {
      try {
        await ApiService.updateProfile(newDisplayName.trim());
        setCurrentUser({...currentUser, displayName: newDisplayName.trim()});
        setShowNameDialog(false);
        setNewDisplayName('');
      } catch (error) {
        Alert.alert('Error', 'Failed to update name');
      }
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      {text: 'Cancel'},
      {text: 'Logout', onPress: async () => {
        await ApiService.logout();
        navigation.replace('Login');
      }},
    ]);
  };

  return (
    <View style={styles.container}>
      <SecurityBanner />
      <View style={styles.content}>
        <Card style={styles.profileCard}>
          <Card.Content>
            <Text variant="headlineSmall">User Profile</Text>
            <Text variant="bodyMedium" style={styles.email}>{currentUser?.displayName}</Text>
            <Text variant="bodySmall" style={styles.uid}>Your ID: {currentUser?.id}</Text>
            <Text variant="bodySmall" style={styles.shareText}>Share this ID with others to connect</Text>
          </Card.Content>
        </Card>

        <Card style={styles.nameCard}>
          <Card.Content>
            <List.Item
              title="Display Name"
              description={currentUser?.displayName || 'Not set'}
              right={() => <List.Icon icon="pencil" />}
              onPress={() => {
                setNewDisplayName(currentUser?.displayName || '');
                setShowNameDialog(true);
              }}
            />
          </Card.Content>
        </Card>

        <Card style={styles.securityCard}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>Security Status</Text>
            <List.Item
              title="Device Security"
              description={deviceStatus?.isSecure ? 'Secure' : 'Compromised'}
              left={() => <List.Icon icon={deviceStatus?.isSecure ? 'shield-check' : 'shield-alert'} />}
            />
            <List.Item
              title="Enhanced Security"
              right={() => <Switch value={securityEnabled} onValueChange={setSecurityEnabled} />}
            />
            <List.Item
              title="Screenshot Protection"
              description="Enabled"
              left={() => <List.Icon icon="security" />}
            />
          </Card.Content>
        </Card>

        <Button mode="outlined" onPress={handleLogout} style={styles.logoutButton}>
          Logout
        </Button>

        <Portal>
          <Dialog visible={showNameDialog} onDismiss={() => setShowNameDialog(false)}>
            <Dialog.Title>Update Display Name</Dialog.Title>
            <Dialog.Content>
              <TextInput
                label="Display Name"
                value={newDisplayName}
                onChangeText={setNewDisplayName}
                selectable={false}
              />
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setShowNameDialog(false)}>Cancel</Button>
              <Button onPress={updateDisplayName}>Update</Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f5f5f5'},
  content: {flex: 1, padding: 16},
  profileCard: {marginBottom: 16},
  nameCard: {marginBottom: 16},
  securityCard: {marginBottom: 32},
  email: {marginTop: 8, opacity: 0.7},
  uid: {marginTop: 4, fontSize: 12, opacity: 0.5},
  shareText: {marginTop: 8, fontSize: 12, opacity: 0.6, fontStyle: 'italic'},
  sectionTitle: {marginBottom: 8},
  logoutButton: {marginTop: 'auto'},
});