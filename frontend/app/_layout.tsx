import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../stores/authStore';

export default function RootLayout() {
  const checkAuth = useAuthStore((state) => state.checkAuth);

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth-callback" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="design/[id]" />
        <Stack.Screen name="book-consultation" />
        <Stack.Screen name="booking-success" />
        <Stack.Screen name="quotation-calculator" />
        <Stack.Screen name="quote-success" />
        <Stack.Screen name="admin-consultations" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="worker" />
        <Stack.Screen name="customer-dashboard" />
        <Stack.Screen name="service/[id]" />
        <Stack.Screen name="vastu-consultation" />
        <Stack.Screen name="vastu-success" />
        <Stack.Screen name="about" />
        <Stack.Screen name="store" />
        <Stack.Screen name="faq" />
        <Stack.Screen name="testimonials" />
        <Stack.Screen name="terms" />
      </Stack>
    </GestureHandlerRootView>
  );
}
