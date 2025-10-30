import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

export default function SecurityBanner() {
  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <Icon name="security" size={16} color="#4CAF50" />
        <Text style={styles.text}>E2EE</Text>
      </View>
      <View style={styles.banner}>
        <Icon name="vpn-lock" size={16} color="#2196F3" />
        <Text style={styles.text}>Tunnel Active</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f5f5f5',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    elevation: 1,
  },
  text: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '600',
  },
});