import React, {useState, useEffect} from 'react';
import {View, FlatList, StyleSheet} from 'react-native';
import {List, Divider, FAB, Text} from 'react-native-paper';
import SecurityBanner from '../components/SecurityBanner';
import ApiService from '../services/ApiService';

export default function ChatListScreen({navigation}) {
  const [contacts, setContacts] = useState([]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadContacts);
    loadContacts();
    return unsubscribe;
  }, [navigation]);

  const loadContacts = async () => {
    try {
      const fetchedContacts = await ApiService.getContacts();
      setContacts(fetchedContacts);
    } catch (error) {
      console.error('Failed to load contacts:', error);
    }
  };
  const renderChat = ({item}) => (
    <List.Item
      title={item.displayName}
      description={`ID: ${item.id.substring(0, 8)}...`}
      right={() => <List.Icon icon="chevron-right" />}
      onPress={() => navigation.navigate('Conversation', {userId: item.id, name: item.displayName})}
    />
  );

  return (
    <View style={styles.container}>
      <SecurityBanner />
      {contacts.length === 0 ? (
        <View style={styles.emptyState}>
          <Text variant="titleMedium" style={styles.emptyTitle}>No Contacts</Text>
          <Text variant="bodyMedium" style={styles.emptyText}>Add contacts by their user ID to start chatting</Text>
        </View>
      ) : (
        <FlatList
          data={contacts}
          renderItem={renderChat}
          keyExtractor={item => item.id}
          ItemSeparatorComponent={Divider}
        />
      )}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => navigation.navigate('AddContact')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#fff'},
  emptyState: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32},
  emptyTitle: {marginBottom: 8, textAlign: 'center'},
  emptyText: {textAlign: 'center', opacity: 0.7},
  fab: {position: 'absolute', margin: 16, right: 0, bottom: 0},
});