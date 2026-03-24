import Constants from 'expo-constants';
import { Platform } from 'react-native';

const trimTrailingSlash = (url: string) => url.replace(/\/+$/, '');

const isPrivateIpv4 = (host: string) => {
  return /^192\.168\./.test(host) || /^10\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
};

function getExpoHost(): string | null {
  const hostUri =
    (Constants.expoConfig as any)?.hostUri ||
    (Constants as any)?.manifest2?.extra?.expoClient?.hostUri ||
    (Constants as any)?.manifest?.debuggerHost;

  if (!hostUri || typeof hostUri !== 'string') {
    return null;
  }

  return hostUri.split(':')[0] || null;
}

// Always use the EXPO_PUBLIC_BACKEND_URL from app.json (set to your backend LAN IP)
export const API_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || "http://192.168.1.33:8000";