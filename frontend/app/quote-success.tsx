import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function QuoteSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ amount?: string }>();

  const amount = Number(params.amount ?? 0);
  const displayAmount = Number.isFinite(amount) && amount > 0
    ? `₹${amount.toLocaleString('en-IN')}`
    : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.content}>
        <Ionicons name="checkmark-circle" size={72} color="#4CAF50" />
        <Text style={styles.title}>Quote Submitted Successfully</Text>
        <Text style={styles.subtitle}>
          Thank you! Our team will contact you shortly.
        </Text>

        {displayAmount && <Text style={styles.amount}>Estimated: {displayAmount}</Text>}

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.replace('/(tabs)/home')}
        >
          <Text style={styles.primaryButtonText}>Go to Home</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#222',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 22,
  },
  amount: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '700',
    color: '#4CAF50',
  },
  primaryButton: {
    marginTop: 28,
    backgroundColor: '#4A90E2',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
