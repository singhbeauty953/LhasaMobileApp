import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import { API_URL } from '../../lib/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const COLORS = {
  primary: '#6B5B95',
  background: '#F8F7FA',
  white: '#FFFFFF',
  text: '#2D2D3A',
  textLight: '#6E6E7A',
  border: '#E8E6ED',
  gold: '#C9A961',
};

interface ServiceDetail {
  title: string;
  description: string;
  image_url?: string;
  price?: number;
  features?: string[];
}

const LOCAL_SERVICE_DETAILS: Record<string, ServiceDetail> = {
  residential: {
    title: 'Residential Interiors',
    description:
      'Complete interior solutions for apartments, flats, and independent homes. We design and execute functional, elegant spaces tailored to your lifestyle and budget.',
    image_url: 'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg',
    features: [
      'Living room, bedroom, and kitchen design',
      'Space planning and material selection',
      'Custom furniture and storage solutions',
      'Turnkey execution with site supervision',
    ],
  },
  commercial: {
    title: 'Commercial Interiors',
    description:
      'Smart and brand-aligned interiors for showrooms, retail stores, and business spaces with a focus on utility, aesthetics, and customer experience.',
    image_url: 'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg',
    features: [
      'Retail and showroom interior concepts',
      'Brand-focused design language',
      'Durable, high-traffic material planning',
      'Execution planning for faster handover',
    ],
  },
  kitchen: {
    title: 'Kitchen Design',
    description:
      'Modern modular kitchen designs that optimize storage, workflow, and style. Built for everyday convenience and long-term durability.',
    image_url: 'https://images.pexels.com/photos/37347/office-sitting-room-executive-sitting.jpg',
    features: [
      'Modular layout and work triangle planning',
      'Cabinet, hardware, and finish selection',
      'Countertop and backsplash recommendations',
      'Appliance integration and utility planning',
    ],
  },
  bedroom: {
    title: 'Bedroom Interiors',
    description:
      'Comfort-focused bedroom interiors with personalized styling, optimized lighting, and wardrobe solutions for organized living.',
    image_url: 'https://images.pexels.com/photos/280232/pexels-photo-280232.jpeg',
    features: [
      'Bed-back design and accent walls',
      'Wardrobe and dressing unit planning',
      'Ambient and task lighting design',
      'Soft-furnishing and color palette guidance',
    ],
  },
  hospitality: {
    title: 'Hospitality Design',
    description:
      'Inviting and efficient interiors for cafes, restaurants, and hospitality spaces that enhance guest experience and operational flow.',
    image_url: 'https://images.pexels.com/photos/4252513/pexels-photo-4252513.jpeg',
    features: [
      'Concept design for guest-facing zones',
      'Seating layout and circulation planning',
      'Lighting and ambience development',
      'Material and finish strategy for upkeep',
    ],
  },
  vastu: {
    title: 'Vastu Consultation',
    description:
      'Vastu-oriented guidance to align your interiors with traditional principles while retaining modern comfort and design quality.',
    image_url: 'https://images.pexels.com/photos/19878527/pexels-photo-19878527.jpeg',
    features: [
      'Room placement and directional analysis',
      'Vastu-compliant interior recommendations',
      'Practical remedies for existing spaces',
      'Balanced integration with modern layouts',
    ],
  },
};

export default function ServiceDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [service, setService] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchService();
  }, [id]);

  const fetchService = async () => {
    const routeId = Array.isArray(id) ? id[0] : id;

    if (!routeId) {
      setLoading(false);
      return;
    }

    try {
      const res = await axios.get(`${API_URL}/api/services/${routeId}`);
      if (res?.data) {
        setService(res.data);
        return;
      }
    } catch {
      // Ignore API errors and use local fallback when available
    }

    const fallbackService = LOCAL_SERVICE_DETAILS[routeId.toLowerCase()];
    if (fallbackService) {
      setService(fallbackService);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.center}>
          <Ionicons name="construct-outline" size={64} color={COLORS.textLight} />
          <Text style={styles.errorTitle}>Service not found</Text>
          <TouchableOpacity style={styles.homeBtn} onPress={() => router.replace('/(tabs)/home')}>
            <Text style={styles.homeBtnText}>Go Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {service.title || 'Service Detail'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {service.image_url && (
          <Image
            source={{ uri: service.image_url }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        )}

        <View style={styles.content}>
          <Text style={styles.title}>{service.title}</Text>

          {service.price != null && (
            <Text style={styles.price}>
              ₹{Number(service.price).toLocaleString('en-IN')}
            </Text>
          )}

          {service.description && (
            <Text style={styles.description}>{service.description}</Text>
          )}

          {service.features && service.features.length > 0 && (
            <View style={styles.featuresSection}>
              <Text style={styles.sectionTitle}>What's Included</Text>
              {service.features.map((f: string, i: number) => (
                <View key={i} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={styles.enquireBtn}
            onPress={() =>
              Linking.openURL(
                `https://wa.me/918448333561?text=${encodeURIComponent(
                  `Hi, I'm interested in your service: ${service.title}`
                )}`
              )
            }
          >
            <Ionicons name="logo-whatsapp" size={20} color="#fff" />
            <Text style={styles.enquireBtnText}>Enquire on WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => router.push('/book-consultation')}
          >
            <Ionicons name="calendar" size={20} color="#fff" />
            <Text style={styles.bookBtnText}>Book Free Consultation</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  heroImage: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.6 },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.gold,
    marginBottom: 12,
  },
  description: { fontSize: 15, color: COLORS.textLight, lineHeight: 23, marginBottom: 20 },
  featuresSection: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  featureText: { fontSize: 14, color: COLORS.textLight, flex: 1, lineHeight: 20 },
  enquireBtn: {
    flexDirection: 'row',
    backgroundColor: '#25D366',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  enquireBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  bookBtn: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bookBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  errorTitle: { fontSize: 18, color: COLORS.textLight, marginTop: 12 },
  homeBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  homeBtnText: { color: COLORS.white, fontWeight: '600', fontSize: 15 },
});
