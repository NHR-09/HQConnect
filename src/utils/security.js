import DeviceInfo from 'react-native-device-info';

export const checkDeviceSecurity = async () => {
  try {
    const isRooted = await DeviceInfo.isEmulator();
    const isJailbroken = await DeviceInfo.isPinOrFingerprintSet();
    
    return {
      isSecure: !isRooted,
      isRooted,
      hasSecurityFeatures: isJailbroken,
    };
  } catch (error) {
    return {
      isSecure: false,
      isRooted: true,
      hasSecurityFeatures: false,
    };
  }
};