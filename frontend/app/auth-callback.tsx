import { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useAuthStore } from '../stores/authStore';
import { API_URL } from '../lib/api';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setUser } = useAuthStore();

  useEffect(() => {
    handleCallback();
  }, []);

  const redirectBasedOnRole = (role: string) => {
    if (role === 'admin') router.replace('/admin');
    else if (role === 'worker') router.replace('/worker');
    else router.replace('/(tabs)/home');
  };

  const handleCallback = async () => {
    try {
      const sessionId = params.session_id as string;
      const accessToken = params.access_token as string;

      if (sessionId) {
        const res = await axios.post(`${API_URL}/api/auth/session`, {
          session_id: sessionId,
        });
        const user = res.data;
        await AsyncStorage.setItem('auth_token', sessionId);
        setUser(user);
        redirectBasedOnRole(user.role);
      } else if (accessToken) {
        const res = await axios.post(`${API_URL}/api/auth/google`, {
          access_token: accessToken,
        });
        const { user, token } = res.data;
        await AsyncStorage.setItem('auth_token', token);
        setUser(user);
        redirectBasedOnRole(user.role);
      } else {
        router.replace('/sign-in');
      }
    } catch {
      router.replace('/sign-in');
    }
  };

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#6B5B95" />
      <Text style={styles.message}>Signing you in...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F7FA',
  },
  message: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
});
