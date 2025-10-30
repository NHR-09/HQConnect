import React, {useState, useEffect} from 'react';
import {View, FlatList, StyleSheet} from 'react-native';
import {TextInput, IconButton, Text, Card, Appbar} from 'react-native-paper';
import SecurityBanner from '../components/SecurityBanner';
import ApiService from '../services/ApiService';

export default function ConversationScreen({route, navigation}) {
  const {userId, name} = route.params;
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    ApiService.startPolling(userId, setMessages);
    return () => ApiService.stopPolling();
  }, [userId]);

  const sendMessage = async () => {
    if (message.trim()) {
      try {
        await ApiService.sendMessage(userId, message.trim());
        setMessage('');
      } catch (error) {
        console.error('Failed to send message:', error);
      }
    }
  };

  const startCall = () => {
    navigation.navigate('Call', {userId, name});
  };

  const renderMessage = ({item}) => {
    const time = new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    
    return (
      <View style={[styles.messageContainer, item.isMe ? styles.myMessage : styles.otherMessage]}>
        <Card style={[styles.messageCard, item.isMe ? styles.myCard : styles.otherCard]}>
          <Card.Content style={styles.messageContent}>
            <Text selectable={false}>{item.decryptedMessage}</Text>
            <Text style={styles.timeText}>{time}</Text>
            <Text style={styles.encryptionText}>🔒 E2EE</Text>
          </Card.Content>
        </Card>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title={name} />
        <Appbar.Action icon="video" onPress={startCall} />
      </Appbar.Header>
      <SecurityBanner />
      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        style={styles.messagesList}
      />
      <View style={styles.inputContainer}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Type a message..."
          style={styles.textInput}
          selectable={false}
        />
        <IconButton icon="send" onPress={sendMessage} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f5f5f5'},
  messagesList: {flex: 1, padding: 16},
  messageContainer: {marginVertical: 4},
  myMessage: {alignItems: 'flex-end'},
  otherMessage: {alignItems: 'flex-start'},
  messageCard: {maxWidth: '80%'},
  myCard: {backgroundColor: '#6200ee'},
  otherCard: {backgroundColor: '#fff'},
  messageContent: {padding: 8},
  timeText: {fontSize: 10, opacity: 0.7, marginTop: 4},
  encryptionText: {fontSize: 8, opacity: 0.5, marginTop: 2},
  inputContainer: {flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff'},
  textInput: {flex: 1, marginRight: 8},
});