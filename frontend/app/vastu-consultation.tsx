import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import axios from 'axios';
import { API_URL } from '../lib/api';

// Theme colors
const COLORS = {
  primary: '#6B5B95',
  primaryDark: '#4A4063',
  accent: '#B8A9C9',
  gold: '#C9A961',
  background: '#F8F7FA',
  white: '#FFFFFF',
  text: '#2D2D3A',
  textLight: '#6E6E7A',
};

const TIME_SLOTS = [
  { label: 'Morning (9 AM - 12 PM)', value: 'morning' },
  { label: 'Afternoon (12 PM - 3 PM)', value: 'afternoon' },
  { label: 'Evening (3 PM - 6 PM)', value: 'evening' },
];

const PROPERTY_TYPES = [
  { label: 'Residential', value: 'residential' },
  { label: 'Commercial', value: 'commercial' },
  { label: 'Office', value: 'office' },
  { label: 'Shop', value: 'shop' },
];

const CONSULTATION_TYPES = [
  { label: 'Vastu Consultation', value: 'consultation', icon: 'compass' },
  { label: 'Vastu Remedy', value: 'remedy', icon: 'leaf' },
  { label: 'Both', value: 'both', icon: 'home' },
];

export default function VastuConsultationScreen() {
  const router = useRouter();
  const { user, token } = useAuthStore();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    consultation_type: 'consultation',
    property_type: 'residential',
    preferred_date: '',
    preferred_time: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    // Validation
    if (!formData.name || !formData.phone || !formData.preferred_date || !formData.preferred_time) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Validate phone number (10 digits)
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return;
    }

    try {
      setLoading(true);

      const headers: any = {
        'Content-Type': 'application/json',
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios.post(`${API_URL}/api/vastu/book`, formData, { headers });
      
      // Get booking ID from response
      const bookingId = response.data?.booking_id || '';
      
      // Stop loading and navigate to success page
      setLoading(false);
      router.replace(`/vastu-success?bookingId=${bookingId}`);
    } catch (error: any) {
      console.error('Error booking Vastu consultation:', error);
      setLoading(false);
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit request. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Vastu Consultation</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.infoIconContainer}>
              <Ionicons name="compass" size={40} color={COLORS.gold} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Vastu Shastra Consultation</Text>
              <Text style={styles.infoText}>
                Get expert guidance on creating harmonious living spaces aligned with Vastu principles
              </Text>
            </View>
          </View>

          {/* Vastu Benefits */}
          <View style={styles.benefitsSection}>
            <Text style={styles.sectionTitle}>What We Offer</Text>
            <View style={styles.benefitsList}>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                <Text style={styles.benefitText}>Complete property Vastu analysis</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                <Text style={styles.benefitText}>Room-by-room recommendations</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                <Text style={styles.benefitText}>Remedies without structural changes</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                <Text style={styles.benefitText}>Energy flow optimization tips</Text>
              </View>
            </View>
          </View>

          {/* Booking Form */}
          <Text style={styles.sectionTitle}>Book Your Consultation</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Name *</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="Enter your full name"
              placeholderTextColor="#999"
              testID="vastu-name-input"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              style={styles.input}
              value={formData.phone}
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
              placeholder="Enter your phone number"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
              maxLength={10}
              testID="vastu-phone-input"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Consultation Type *</Text>
            <View style={styles.consultationTypes}>
              {CONSULTATION_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={[
                    styles.consultationType,
                    formData.consultation_type === type.value && styles.consultationTypeSelected,
                  ]}
                  onPress={() => setFormData({ ...formData, consultation_type: type.value })}
                  testID={`vastu-type-${type.value}`}
                >
                  <Ionicons 
                    name={type.icon as any} 
                    size={24} 
                    color={formData.consultation_type === type.value ? '#fff' : COLORS.primary} 
                  />
                  <Text
                    style={[
                      styles.consultationTypeText,
                      formData.consultation_type === type.value && styles.consultationTypeTextSelected,
                    ]}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Property Type *</Text>
            <View style={styles.chipsContainer}>
              {PROPERTY_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={[
                    styles.chip,
                    formData.property_type === type.value && styles.chipSelected,
                  ]}
                  onPress={() => setFormData({ ...formData, property_type: type.value })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      formData.property_type === type.value && styles.chipTextSelected,
                    ]}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Preferred Date *</Text>
            <TextInput
              style={styles.input}
              value={formData.preferred_date}
              onChangeText={(text) => setFormData({ ...formData, preferred_date: text })}
              placeholder="e.g., 25 Dec 2024 or Tomorrow"
              placeholderTextColor="#999"
              testID="vastu-date-input"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Preferred Time *</Text>
            <View style={styles.timeSlots}>
              {TIME_SLOTS.map((slot) => (
                <TouchableOpacity
                  key={slot.value}
                  style={[
                    styles.timeSlot,
                    formData.preferred_time === slot.value && styles.timeSlotSelected,
                  ]}
                  onPress={() => setFormData({ ...formData, preferred_time: slot.value })}
                  testID={`vastu-time-${slot.value}`}
                >
                  <Text
                    style={[
                      styles.timeSlotText,
                      formData.preferred_time === slot.value && styles.timeSlotTextSelected,
                    ]}
                  >
                    {slot.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Additional Notes (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.message}
              onChangeText={(text) => setFormData({ ...formData, message: text })}
              placeholder="Any specific concerns or requirements..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              testID="vastu-notes-input"
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            testID="vastu-submit-btn"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="calendar-outline" size={20} color="#fff" />
                <Text style={styles.submitButtonText}>Book Consultation</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Contact Info */}
          <View style={styles.contactSection}>
            <Text style={styles.contactText}>Or call us directly:</Text>
            <TouchableOpacity
              style={styles.phoneButton}
              onPress={() => {
                import('react-native').then(({ Linking }) => Linking.openURL('tel:+918448333561'));
              }}
            >
              <Ionicons name="call" size={18} color={COLORS.primary} />
              <Text style={styles.phoneButtonText}>+91 8448333561</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#F5F0FF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  infoIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 14,
    color: COLORS.textLight,
    lineHeight: 20,
  },
  benefitsSection: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  benefitsList: {
    gap: 12,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  benefitText: {
    fontSize: 14,
    color: COLORS.text,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 100,
    paddingTop: 14,
  },
  consultationTypes: {
    gap: 10,
  },
  consultationType: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  consultationTypeSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  consultationTypeText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  consultationTypeTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#fff',
  },
  timeSlots: {
    gap: 10,
  },
  timeSlot: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  timeSlotSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  timeSlotText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  timeSlotTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 10,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  contactSection: {
    alignItems: 'center',
    marginTop: 30,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  contactText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  phoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F5F0FF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  phoneButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
