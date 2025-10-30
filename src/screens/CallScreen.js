import React, {useState, useEffect, useRef} from 'react';
import {View, StyleSheet, Dimensions} from 'react-native';
import {Button, Text, Card, IconButton, Appbar} from 'react-native-paper';
import {RTCPeerConnection, RTCView, mediaDevices, RTCIceCandidate, RTCSessionDescription} from 'react-native-webrtc';
import SecurityBanner from '../components/SecurityBanner';
import WebSocketService from '../services/WebSocketService';

const {width, height} = Dimensions.get('window');

export default function CallScreen({route, navigation}) {
  const {userId, name} = route.params || {};
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [inCall, setInCall] = useState(false);
  const peerConnection = useRef(null);

  useEffect(() => {
    initializeCall();
    setupWebSocketListeners();
    return cleanup;
  }, []);

  const initializeCall = async () => {
    const stream = await mediaDevices.getUserMedia({video: true, audio: true});
    setLocalStream(stream);
    
    peerConnection.current = new RTCPeerConnection({
      iceServers: [{urls: 'stun:stun.l.google.com:19302'}]
    });
    
    peerConnection.current.addStream(stream);
    peerConnection.current.onaddstream = (event) => setRemoteStream(event.stream);
    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate) {
        WebSocketService.send({type: 'ice-candidate', candidate: event.candidate, targetId: userId});
      }
    };
  };

  const setupWebSocketListeners = () => {
    WebSocketService.on('offer', handleOffer);
    WebSocketService.on('answer', handleAnswer);
    WebSocketService.on('ice-candidate', handleIceCandidate);
  };

  const handleOffer = async (data) => {
    await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data.offer));
    const answer = await peerConnection.current.createAnswer();
    await peerConnection.current.setLocalDescription(answer);
    WebSocketService.send({type: 'answer', answer, targetId: data.senderId});
    setInCall(true);
  };

  const handleAnswer = async (data) => {
    await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data.answer));
  };

  const handleIceCandidate = async (data) => {
    await peerConnection.current.addIceCandidate(new RTCIceCandidate(data.candidate));
  };

  const startCall = async () => {
    const offer = await peerConnection.current.createOffer();
    await peerConnection.current.setLocalDescription(offer);
    WebSocketService.send({type: 'offer', offer, targetId: userId});
    setInCall(true);
  };

  const endCall = () => {
    peerConnection.current?.close();
    localStream?.getTracks().forEach(track => track.stop());
    setInCall(false);
    navigation.goBack();
  };

  const cleanup = () => {
    WebSocketService.off('offer', handleOffer);
    WebSocketService.off('answer', handleAnswer);
    WebSocketService.off('ice-candidate', handleIceCandidate);
    endCall();
  };

  if (inCall) {
    return (
      <View style={styles.container}>
        <Appbar.Header>
          <Appbar.Content title={name || 'Secure Call'} />
        </Appbar.Header>
        <SecurityBanner />
        <View style={styles.videoContainer}>
          {remoteStream && (
            <RTCView
              streamURL={remoteStream.toURL()}
              style={styles.remoteVideo}
              objectFit="cover"
            />
          )}
          {localStream && (
            <RTCView
              streamURL={localStream.toURL()}
              style={styles.localVideo}
              objectFit="cover"
            />
          )}
          <View style={styles.callControls}>
            <IconButton
              icon="call-end"
              size={50}
              iconColor="white"
              containerColor="#f44336"
              onPress={endCall}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title={name || 'Call'} />
      </Appbar.Header>
      <SecurityBanner />
      <View style={styles.content}>
        <Button mode="contained" onPress={startCall} style={styles.startButton}>
          Start Video Call
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#000'},
  content: {flex: 1, padding: 16, backgroundColor: '#f5f5f5'},
  videoContainer: {flex: 1, position: 'relative'},
  remoteVideo: {width, height: height - 200, backgroundColor: '#000'},
  localVideo: {position: 'absolute', top: 20, right: 20, width: 120, height: 160, borderRadius: 8},
  callControls: {position: 'absolute', bottom: 50, alignSelf: 'center'},
  startButton: {marginTop: 50},
});