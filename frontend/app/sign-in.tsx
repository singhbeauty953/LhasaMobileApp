import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import axios from 'axios';
import { API_URL } from '../lib/api';

type SignInStep = 'login' | 'verify';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_WEB_CLIENT_ID = '969612692939-t2sh7tggcmaolajj5aivm0l1reuh0n0b.apps.googleusercontent.com';

export default function SignInScreen() {
  const router = useRouter();
  const { login, setUser, verifyEmail, resendVerification } = useAuthStore();
  
  const [step, setStep] = useState<SignInStep>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      const { user } = await login(email, password);
      
      // Navigate based on role
      if (user.role === 'admin') {
        router.replace('/admin');
      } else if (user.role === 'worker') {
        router.replace('/worker');
      } else {
        router.replace('/(tabs)/home');
      }
    } catch (error: any) {
      const msg = error.message || 'Login failed';
      if (msg.toLowerCase().includes('verify your email')) {
        // Email not verified - show verification step
        setStep('verify');
        setResendCooldown(60);
        const timer = setInterval(() => {
          setResendCooldown((prev) => {
            if (prev <= 1) { clearInterval(timer); return 0; }
            return prev - 1;
          });
        }, 1000);
        // Auto-resend OTP so the user gets a fresh code
        try { await resendVerification(email); } catch (_e) {}
        Alert.alert('Email Not Verified', 'Please verify your email first. We\'ve sent a new OTP to your email.');
      } else {
        Alert.alert('Login Error', msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!otp || otp.length !== 6) {
      Alert.alert('Error', 'Please enter the 6-digit OTP');
      return;
    }
    setIsLoading(true);
    try {
      const { user } = await verifyEmail(email, otp);
      Alert.alert('Success', 'Email verified! Welcome to Lhasa Interiors.', [
        {
          text: 'OK',
          onPress: () => {
            if (user.role === 'admin') router.replace('/admin');
            else if (user.role === 'worker') router.replace('/worker');
            else router.replace('/(tabs)/home');
          },
        },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    try {
      await resendVerification(email);
      Alert.alert('Success', 'A new OTP has been sent to your email');
      setResendCooldown(60);
      const timer = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) { clearInterval(timer); return 0; }
          return prev - 1;
        });
      }, 1000);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to resend OTP');
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      // Expo auth proxy redirect URI (registered in Google Cloud Console)
      const proxyRedirectUri = 'https://auth.expo.io/@anonymous/lhasa-interiors';
      // App deep link for the proxy to redirect back to
      const returnUrl = Linking.createURL('auth-callback');

      const googleAuthUrl =
        `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${GOOGLE_WEB_CLIENT_ID}` +
        `&redirect_uri=${encodeURIComponent(proxyRedirectUri)}` +
        `&response_type=token` +
        `&scope=${encodeURIComponent('profile email')}`;

      // Route through Expo auth proxy: /start stores returnUrl then redirects to Google
      const proxyStartUrl = `${proxyRedirectUri}/start?authUrl=${encodeURIComponent(googleAuthUrl)}&returnUrl=${encodeURIComponent(returnUrl)}`;

      const result = await WebBrowser.openAuthSessionAsync(proxyStartUrl, returnUrl);

      if (result.type === 'success' && result.url) {
        // Extract access_token from fragment or query params
        let accessToken: string | null = null;

        const fragment = result.url.split('#')[1];
        if (fragment) {
          accessToken = new URLSearchParams(fragment).get('access_token');
        }
        if (!accessToken) {
          const query = result.url.split('?')[1]?.split('#')[0];
          if (query) {
            accessToken = new URLSearchParams(query).get('access_token');
          }
        }

        if (!accessToken) {
          Alert.alert('Error', 'Google sign-in failed. No access token received.');
          return;
        }

        // Send access token to backend for verification and login/register
        const res = await axios.post(`${API_URL}/api/auth/google`, {
          access_token: accessToken,
        });

        const { user, token } = res.data;

        // Save to auth store
        const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
        await AsyncStorage.setItem('auth_token', token);
        setUser(user);

        // Navigate based on role
        if (user.role === 'admin') {
          router.replace('/admin');
        } else if (user.role === 'worker') {
          router.replace('/worker');
        } else {
          router.replace('/(tabs)/home');
        }
      } else if (result.type === 'cancel' || result.type === 'dismiss') {
        // User cancelled — do nothing
      } else {
        Alert.alert('Error', 'Google sign-in failed. Please try again.');
      }
    } catch (error: any) {
      console.error('Google sign-in error:', error);
      Alert.alert('Error', error?.response?.data?.detail || 'Google sign-in failed');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Email verification step (shown when login fails due to unverified email)
  if (step === 'verify') {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => { setStep('login'); setOtp(''); }}
            >
              <Ionicons name="arrow-back" size={24} color="#333" />
            </TouchableOpacity>

            <View style={styles.logoSection}>
              <View style={styles.logoContainer}>
                <Ionicons name="mail-open" size={48} color="#7B2D8E" />
              </View>
              <Text style={styles.title}>Verify Your Email</Text>
              <Text style={styles.subtitle}>
                We've sent a 6-digit OTP to{'\n'}
                <Text style={{ fontWeight: 'bold', color: '#7B2D8E' }}>{email}</Text>
              </Text>
            </View>

            <View style={styles.form}>
              <View style={styles.inputContainer}>
                <Ionicons name="keypad-outline" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { fontSize: 20, letterSpacing: 8, textAlign: 'center' }]}
                  placeholder="000000"
                  placeholderTextColor="#ccc"
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>

              <TouchableOpacity
                style={[styles.signInButton, isLoading && { opacity: 0.7 }]}
                onPress={handleVerifyEmail}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.signInButtonText}>Verify Email</Text>
                )}
              </TouchableOpacity>

              <View style={{ alignItems: 'center', marginTop: 20 }}>
                <Text style={{ color: '#666', fontSize: 14 }}>Didn't receive the OTP?</Text>
                <TouchableOpacity
                  onPress={handleResendOtp}
                  disabled={resendCooldown > 0}
                  style={{ marginTop: 8 }}
                >
                  <Text style={{
                    color: resendCooldown > 0 ? '#999' : '#7B2D8E',
                    fontWeight: '600',
                    fontSize: 15,
                  }}>
                    {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')}
            data-testid="sign-in-back-btn"
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>

          {/* Logo Section */}
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              <Ionicons name="home" size={48} color="#7B2D8E" />
            </View>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to continue to Lhasa Interiors</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                data-testid="sign-in-email-input"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                data-testid="sign-in-password-input"
              />
              <TouchableOpacity 
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
                data-testid="sign-in-toggle-password"
              >
                <Ionicons 
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'} 
                  size={20} 
                  color="#999" 
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={styles.forgotPassword}
              onPress={() => router.push('/forgot-password')}
              data-testid="sign-in-forgot-password"
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.signInButton, isLoading && styles.signInButtonDisabled]}
              onPress={handleSignIn}
              disabled={isLoading}
              data-testid="sign-in-submit-btn"
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.signInButtonText}>Sign In</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Sign In */}
            <TouchableOpacity 
              style={[styles.googleButton, isGoogleLoading && styles.signInButtonDisabled]}
              onPress={handleGoogleSignIn}
              disabled={isGoogleLoading}
              data-testid="sign-in-google-btn"
            >
              {isGoogleLoading ? (
                <ActivityIndicator color="#333" />
              ) : (
                <>
                  <Ionicons name="logo-google" size={20} color="#333" />
                  <Text style={styles.googleButtonText}>Continue with Google</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Sign Up Link */}
            <View style={styles.signUpContainer}>
              <Text style={styles.signUpText}>Don't have an account? </Text>
              <TouchableOpacity 
                onPress={() => router.push('/sign-up')}
                data-testid="sign-in-go-to-signup"
              >
                <Text style={styles.signUpLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  form: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  eyeIcon: {
    padding: 4,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#7B2D8E',
    fontWeight: '500',
  },
  signInButton: {
    backgroundColor: '#7B2D8E',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  signInButtonDisabled: {
    opacity: 0.6,
  },
  signInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#999',
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    height: 56,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 24,
    gap: 12,
  },
  googleButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signUpText: {
    fontSize: 14,
    color: '#666',
  },
  signUpLink: {
    fontSize: 14,
    color: '#7B2D8E',
    fontWeight: '600',
  },
});
