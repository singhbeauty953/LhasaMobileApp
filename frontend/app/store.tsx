import { View, Text, StyleSheet, ScrollView, Image, Linking, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TouchableOpacity } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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

const STORE_IMAGES = [
  'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg',
  'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg',
  'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg',
];

const STORE_HIGHLIGHTS = [
  { icon: 'eye', title: 'Live Displays', desc: 'Experience our designs in person with full-scale room setups' },
  { icon: 'cube', title: 'Material Library', desc: 'Browse 1000+ materials, finishes, and color options' },
  { icon: 'people', title: 'Expert Guidance', desc: 'One-on-one consultation with our design experts' },
  { icon: 'desktop', title: '3D Visualization', desc: 'See your design in 3D before we build it' },
];

const STORE_ADDRESS = 'T3-841, Golden I, Techzone 4, Greater Noida West, Noida, Uttar Pradesh, 201009';
const STORE_QUERY = encodeURIComponent('Golden I, Techzone 4, Greater Noida West, Uttar Pradesh 201009');

const openDirections = () => {
  const url = Platform.select({
    ios: `maps:0,0?daddr=${STORE_QUERY}`,
    android: `google.navigation:q=${STORE_QUERY}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${STORE_QUERY}`,
  });
  Linking.openURL(url);
};

const openMap = () => {
  const url = Platform.select({
    ios: `maps:0,0?q=${STORE_QUERY}`,
    android: `geo:0,0?q=${STORE_QUERY}`,
    default: `https://www.google.com/maps/search/?api=1&query=${STORE_QUERY}`,
  });
  Linking.openURL(url);
};

export default function StoreScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Visit Our Store</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Store Banner */}
        <Image
          source={{ uri: STORE_IMAGES[0] }}
          style={styles.bannerImage}
        />

        {/* Store Info */}
        <View style={styles.section}>
          <Text style={styles.storeName}>Lhasa Interiors Experience Center</Text>
          <Text style={styles.storeTagline}>Walk in. Get inspired. Walk out with your dream design.</Text>
        </View>

        {/* Address Card */}
        <View style={styles.addressCard}>
          <TouchableOpacity style={styles.addressRow} onPress={openMap}>
            <Ionicons name="location" size={22} color={COLORS.primary} />
            <View style={styles.addressInfo}>
              <Text style={styles.addressTitle}>Store Address</Text>
              <Text style={styles.addressText}>{STORE_ADDRESS}</Text>
              <Text style={styles.mapLink}>View on Map →</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.addressRow}>
            <Ionicons name="time" size={22} color={COLORS.primary} />
            <View style={styles.addressInfo}>
              <Text style={styles.addressTitle}>Store Timings</Text>
              <Text style={styles.addressText}>Mon - Sat: 10:00 AM - 8:00 PM{'\n'}Sunday: 11:00 AM - 6:00 PM</Text>
            </View>
          </View>
          <View style={styles.addressRow}>
            <Ionicons name="call" size={22} color={COLORS.primary} />
            <View style={styles.addressInfo}>
              <Text style={styles.addressTitle}>Phone</Text>
              <Text style={styles.addressText}>+91 8448333561</Text>
            </View>
          </View>

          {/* Directions Button */}
          <TouchableOpacity style={styles.getDirectionsButton} onPress={openDirections}>
            <Ionicons name="navigate" size={20} color="#fff" />
            <Text style={styles.getDirectionsText}>Get Directions</Text>
          </TouchableOpacity>
        </View>

        {/* Store Highlights */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What You'll Find</Text>
          {STORE_HIGHLIGHTS.map((item, idx) => (
            <View key={idx} style={styles.highlightCard}>
              <View style={styles.highlightIcon}>
                <Ionicons name={item.icon as any} size={24} color={COLORS.white} />
              </View>
              <View style={styles.highlightInfo}>
                <Text style={styles.highlightTitle}>{item.title}</Text>
                <Text style={styles.highlightDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Store Gallery */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Store Gallery</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.galleryScroll}>
            {STORE_IMAGES.map((img, idx) => (
              <Image key={idx} source={{ uri: img }} style={styles.galleryImage} />
            ))}
          </ScrollView>
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <Text style={styles.ctaTitle}>Plan Your Visit</Text>
          <Text style={styles.ctaSubtitle}>Book a free consultation at our store</Text>
          <View style={styles.ctaButtons}>
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => router.push('/book-consultation')}
            >
              <Ionicons name="calendar" size={18} color="#fff" />
              <Text style={styles.ctaButtonText}>Book Appointment</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.directionsBtn}
              onPress={openDirections}
            >
              <Ionicons name="navigate" size={18} color={COLORS.primary} />
              <Text style={styles.directionsBtnText}>Get Directions</Text>
            </TouchableOpacity>
          </View>
        </View>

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
  bannerImage: { width: '100%', height: 200, resizeMode: 'cover' },
  section: { padding: 20 },
  storeName: { fontSize: 24, fontWeight: '800', color: COLORS.primary, marginBottom: 6 },
  storeTagline: { fontSize: 15, color: COLORS.textLight, lineHeight: 22 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 16 },
  addressCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 20,
    gap: 18,
  },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  addressInfo: { flex: 1 },
  addressTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  addressText: { fontSize: 14, color: COLORS.textLight, lineHeight: 20 },
  mapLink: { fontSize: 13, color: COLORS.primary, fontWeight: '600', marginTop: 4 },
  getDirectionsButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  getDirectionsText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  highlightIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightInfo: { marginLeft: 14, flex: 1 },
  highlightTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  highlightDesc: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  galleryScroll: { marginTop: 4 },
  galleryImage: {
    width: SCREEN_WIDTH * 0.7,
    height: 180,
    borderRadius: 12,
    marginRight: 12,
    resizeMode: 'cover',
  },
  ctaSection: {
    margin: 16,
    padding: 24,
    backgroundColor: '#F5F0FF',
    borderRadius: 16,
    alignItems: 'center',
  },
  ctaTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  ctaSubtitle: { fontSize: 14, color: COLORS.textLight, marginBottom: 20 },
  ctaButtons: { flexDirection: 'row', gap: 12 },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    gap: 8,
  },
  ctaButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  directionsBtn: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    gap: 8,
  },
  directionsBtnText: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
});
