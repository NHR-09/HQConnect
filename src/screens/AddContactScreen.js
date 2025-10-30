import React, {useState} from 'react';
import {View, StyleSheet, Alert} from 'react-native';
import {TextInput, Button, Text, Card, Appbar} from 'react-native-paper';
import SecurityBanner from '../components/SecurityBanner';
import ApiService from '../services/ApiService';

export default function AddContactScreen({navigation}) {
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);

  const addContact = async () => {
    if (!userId.trim()) return;
    
    setLoading(true);
    try {
      const user = await ApiService.getUserById(userId.trim());
      if (user) {
        await ApiService.addContact(user);
        Alert.alert('Success', `Added ${user.displayName} to contacts`, [
          {text: 'OK', onPress: () => navigation.goBack()}
        ]);
      } else {
        Alert.alert('Error', 'User not found');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add contact');
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Add Contact" />
      </Appbar.Header>
      <SecurityBanner />
      <View style={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.title}>Add New Contact</Text>
            <Text variant="bodyMedium" style={styles.subtitle}>Enter user ID to add contact</Text>
            <TextInput
              label="User ID"
              value={userId}
              onChangeText={setUserId}
              style={styles.input}
              selectable={false}
              placeholder="e.g., 3436ef63-2af0-4354-8a0d-9fe1b6b77ac0"
            />
            <Button mode="contained" onPress={addContact} loading={loading} style={styles.button}>
              Add Contact
            </Button>
          </Card.Content>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f5f5f5'},
  content: {flex: 1, padding: 16, justifyContent: 'center'},
  card: {padding: 16},
  title: {textAlign: 'center', marginBottom: 8},
  subtitle: {textAlign: 'center', marginBottom: 24, opacity: 0.7},
  input: {marginBottom: 16},
  button: {marginTop: 16},
});