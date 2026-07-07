import { Platform } from 'react-native';

const PRODUCTION_API = 'https://rimowallet.rimozo.com/api';

function getDevApiUrl() {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
}

export const API_BASE_URL = __DEV__ ? getDevApiUrl() : PRODUCTION_API;
