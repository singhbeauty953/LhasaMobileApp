import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TouchableOpacity } from 'react-native';

const COLORS = {
  primary: '#6B5B95',
  primaryDark: '#4A4063',
  accent: '#B8A9C9',
  gold: '#C9A961',
  background: '#F8F7FA',
  white: '#FFFFFF',
  text: '#2D2D3A',
  textLight: '#6E6E7A',
  border: '#E8E6ED',
};

export default function TermsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Privacy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>
        <Text style={styles.lastUpdated}>Last updated: March 2026</Text>

        <Text style={styles.sectionTitle}>Terms of Service</Text>

        <Text style={styles.subTitle}>1. Acceptance of Terms</Text>
        <Text style={styles.bodyText}>
          By using the Lhasa Interiors mobile application, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the app.
        </Text>

        <Text style={styles.subTitle}>2. Services</Text>
        <Text style={styles.bodyText}>
          Lhasa Interiors provides interior design consultation, design services, project execution, and Vastu consultation services. All services are subject to availability and may vary by location.
        </Text>

        <Text style={styles.subTitle}>3. Booking & Consultations</Text>
        <Text style={styles.bodyText}>
          Free consultations booked through the app are subject to designer availability. We will confirm your appointment within 24 hours. Cancellations should be made at least 4 hours in advance.
        </Text>

        <Text style={styles.subTitle}>4. Quotations & Pricing</Text>
        <Text style={styles.bodyText}>
          Quotations generated through the app are estimates and may vary based on actual site conditions, material selections, and design changes. Final pricing will be confirmed after a detailed site survey.
        </Text>

        <Text style={styles.subTitle}>5. Warranty</Text>
        <Text style={styles.bodyText}>
          We provide warranty on our products and workmanship as specified in your contract. Warranty terms vary by product category and are detailed in your project agreement.
        </Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Privacy Policy</Text>

        <Text style={styles.subTitle}>1. Information We Collect</Text>
        <Text style={styles.bodyText}>
          We collect personal information including your name, phone number, email address, and project details when you register or book a consultation. We may also collect device information for app improvement.
        </Text>

        <Text style={styles.subTitle}>2. How We Use Your Information</Text>
        <Text style={styles.bodyText}>
          Your information is used to provide design services, communicate about your projects, send appointment reminders, and improve our services. We do not sell your personal information to third parties.
        </Text>

        <Text style={styles.subTitle}>3. Data Security</Text>
        <Text style={styles.bodyText}>
          We implement appropriate security measures to protect your personal information. However, no method of electronic transmission is 100% secure, and we cannot guarantee absolute security.
        </Text>

        <Text style={styles.subTitle}>4. Your Rights</Text>
        <Text style={styles.bodyText}>
          You have the right to access, correct, or delete your personal information. Contact us at +91 8448333561 or visit our store to exercise these rights.
        </Text>

        <Text style={styles.subTitle}>5. Contact Us</Text>
        <Text style={styles.bodyText}>
          For any questions about these Terms or Privacy Policy, please contact us at:{'\n'}
          Phone: +91 8448333561{'\n'}
          Location: Greater Noida West, UP
        </Text>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  content: { padding: 20 },
  lastUpdated: { fontSize: 13, color: COLORS.textLight, marginBottom: 20, fontStyle: 'italic' },
  sectionTitle: { fontSize: 22, fontWeight: '700', color: COLORS.primary, marginBottom: 16 },
  subTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: 16, marginBottom: 6 },
  bodyText: { fontSize: 14, color: COLORS.textLight, lineHeight: 22, marginBottom: 8 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 24 },
});
