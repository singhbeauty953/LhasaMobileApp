import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../stores/authStore';

export default function IndexScreen() {
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuthStore();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated && user) {
        if (user.role === 'admin') {
          router.replace('/admin');
        } else if (user.role === 'worker') {
          router.replace('/worker');
        } else {
          router.replace('/(tabs)/home');
        }
      } else {
        // Unauthenticated users land on the public home page.
        // Individual protected screens (booking, profile actions) handle their own auth checks.
        router.replace('/(tabs)/home');
      }
    }
  }, [isLoading, isAuthenticated, user]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8F7FA' }}>
      <ActivityIndicator size="large" color="#6B5B95" />
    </View>
  );
}
