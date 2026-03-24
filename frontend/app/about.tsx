import { View, Text, StyleSheet, ScrollView, Image, Linking } from 'react-native';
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

const LOGO_URL = 'https://customer-assets.emergentagent.com/job_lhasa-app/artifacts/bu69n9jb_WhatsApp%20Image%202024-06-07%20at%201.43.11%20AM.jpeg';

const TEAM_MEMBERS = [
  { name: 'Expert Designers', icon: 'color-palette', desc: '10+ years of experience in interior design' },
  { name: 'Vastu Consultants', icon: 'compass', desc: 'Certified Vastu Shastra experts' },
  { name: 'Project Managers', icon: 'briefcase', desc: 'Dedicated project management team' },
  { name: 'Skilled Craftsmen', icon: 'construct', desc: 'Highly trained execution team' },
];

export default function AboutScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>About Lhasa</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.heroSection}>
          <Image source={{ uri: LOGO_URL }} style={styles.logo} resizeMode="contain" />
          <Text style={styles.heroTitle}>Lhasa Interiors</Text>
          <Text style={styles.heroTagline}>Creating Spaces, Making Memories</Text>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Who We Are</Text>
          <Text style={styles.bodyText}>
            Lhasa Interiors is a premium interior design firm based in Greater Noida West, serving the entire Delhi-NCR region. We specialize in creating beautiful, functional, and Vastu-compliant living and working spaces.
          </Text>
          <Text style={styles.bodyText}>
            With over a decade of experience, we have transformed hundreds of homes and offices into stunning spaces that reflect our clients' personalities and lifestyles.
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>500+</Text>
            <Text style={styles.statLabel}>Projects Completed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>10+</Text>
            <Text style={styles.statLabel}>Years Experience</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>98%</Text>
            <Text style={styles.statLabel}>Happy Clients</Text>
          </View>
        </View>

        {/* Mission & Vision */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Our Mission</Text>
          <Text style={styles.bodyText}>
            To deliver world-class interior design solutions that blend aesthetics with functionality, ensuring every space tells a unique story while adhering to Vastu principles for harmonious living.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Our Vision</Text>
          <Text style={styles.bodyText}>
            To be the most trusted and preferred interior design brand in India, known for innovation, quality craftsmanship, and customer satisfaction.
          </Text>
        </View>

        {/* Team */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Our Team</Text>
          {TEAM_MEMBERS.map((member, idx) => (
            <View key={idx} style={styles.teamCard}>
              <View style={styles.teamIcon}>
                <Ionicons name={member.icon as any} size={24} color={COLORS.primary} />
              </View>
              <View style={styles.teamInfo}>
                <Text style={styles.teamName}>{member.name}</Text>
                <Text style={styles.teamDesc}>{member.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Contact Info */}
        <View style={styles.contactSection}>
          <Text style={styles.sectionTitle}>Get In Touch</Text>
          <View style={styles.contactItem}>
            <Ionicons name="location" size={20} color={COLORS.primary} />
            <Text style={styles.contactText}>Greater Noida West, Uttar Pradesh</Text>
          </View>
          <View style={styles.contactItem}>
            <Ionicons name="call" size={20} color={COLORS.primary} />
            <Text style={styles.contactText}>+91 8448333561</Text>
          </View>
          <View style={styles.contactItem}>
            <Ionicons name="globe" size={20} color={COLORS.primary} />
            <Text style={styles.contactText}>www.lhasainteriors.com</Text>
          </View>
          <View style={styles.contactItem}>
            <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
            <TouchableOpacity onPress={() => Linking.openURL('https://wa.me/918448333561')}>
              <Text style={[styles.contactText, { color: COLORS.primary }]}>Chat on WhatsApp</Text>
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
  heroSection: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: COLORS.background,
  },
  logo: { width: 80, height: 80, borderRadius: 40, marginBottom: 16 },
  heroTitle: { fontSize: 26, fontWeight: '800', color: COLORS.primary, marginBottom: 4 },
  heroTagline: { fontSize: 15, color: COLORS.textLight, fontStyle: 'italic' },
  section: { padding: 20 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  bodyText: { fontSize: 15, color: COLORS.textLight, lineHeight: 24, marginBottom: 12 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    paddingHorizontal: 16,
    backgroundColor: COLORS.primary,
    marginHorizontal: 16,
    borderRadius: 16,
  },
  statCard: { alignItems: 'center' },
  statNumber: { fontSize: 28, fontWeight: '800', color: COLORS.gold },
  statLabel: { fontSize: 12, color: '#fff', marginTop: 4 },
  teamCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  teamIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.accent,
  },
  teamInfo: { marginLeft: 14, flex: 1 },
  teamName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  teamDesc: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  contactSection: { padding: 20, backgroundColor: COLORS.background, marginHorizontal: 16, borderRadius: 16 },
  contactItem: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  contactText: { fontSize: 14, color: COLORS.text },
});
