import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../lib/api';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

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
  border: '#E8E6ED',
};

// Real Client Testimonials from Lhasa Interiors Website
const CLIENT_TESTIMONIALS = [
  {
    id: '1',
    name: 'Sandeep Pandey',
    rating: 5,
    testimonial: 'Lhasa Interiors exceeded my expectations with their exceptional design skills. From start to finish, they made the entire process smooth and enjoyable. If you\'re in Gurgaon or Noida and need interior design services, Lhasa Interiors is the best choice.',
  },
  {
    id: '2',
    name: 'Utkarsh Shukla',
    rating: 5,
    testimonial: 'Lhasa Interiors delivered outstanding results for my Noida home renovation. Their design team is incredibly talented. If you need expert interior design in Gurgaon, Noida, or anywhere in Delhi NCR, look no further than Lhasa Interiors!',
  },
  {
    id: '3',
    name: 'Manish Verma',
    rating: 5,
    testimonial: 'Lhasa Interiors expertise in interior design transformed my Noida home into a modern masterpiece. If you\'re in Delhi NCR, their service is a must-try. Highly recommend for anyone looking for top-notch interior design!',
  },
  {
    id: '4',
    name: 'Tanya Narayan',
    rating: 5,
    testimonial: 'Lhasa Interiors did an outstanding job with my Noida home renovation. Their design team is incredibly detail-oriented, ensuring every element was just right. The online service made everything hassle-free.',
  },
  {
    id: '5',
    name: 'Amit Jain',
    rating: 5,
    testimonial: 'Every detail matters to me, and Lhasa Interiors didn\'t miss a single one. They transformed my Gurgaon office into a stylish and functional space. The online service was a huge plus, making coordination seamless.',
  },
];

// Gallery Images for showcase
const SHOWCASE_IMAGES = [
  'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg',
  'https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg',
  'https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg',
  'https://images.pexels.com/photos/260689/pexels-photo-260689.jpeg',
];

interface Consultation {
  consultation_id: string;
  name: string;
  email: string;
  phone: string;
  property_type: string;
  budget: string;
  city: string;
  requirements: string;
  status: string;
  created_at: string;
}

export default function ProjectsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'showcase' | 'my'>('showcase');

  useEffect(() => {
    if (isAuthenticated && activeTab === 'my') {
      fetchConsultations();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, activeTab]);

  const fetchConsultations = async () => {
    try {
      const token = await AsyncStorage.getItem('session_token');
      if (!token) return;

      const response = await axios.get(`${API_URL}/api/consultations/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConsultations(response.data);
    } catch (error) {
      console.error('Error fetching consultations:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    if (activeTab === 'my') {
      fetchConsultations();
    } else {
      setRefreshing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#FF9800';
      case 'in_progress': return '#2196F3';
      case 'completed': return '#4CAF50';
      default: return '#999';
    }
  };

  const renderStars = (rating: number) => (
    <View style={styles.starsContainer}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons
          key={star}
          name={star <= rating ? 'star' : 'star-outline'}
          size={16}
          color="#FFD700"
        />
      ))}
    </View>
  );

  const renderTestimonial = ({ item }: { item: typeof CLIENT_TESTIMONIALS[0] }) => (
    <View style={styles.testimonialCard}>
      <View style={styles.testimonialHeader}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
        </View>
        <View style={styles.testimonialMeta}>
          <Text style={styles.clientName}>{item.name}</Text>
          {renderStars(item.rating)}
        </View>
      </View>
      <Text style={styles.testimonialText}>"{item.testimonial}"</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Our Work</Text>
        <TouchableOpacity onPress={() => router.push('/book-consultation')}>
          <Ionicons name="add-circle" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'showcase' && styles.tabActive]}
          onPress={() => setActiveTab('showcase')}
        >
          <Text style={[styles.tabText, activeTab === 'showcase' && styles.tabTextActive]}>
            Reviews
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'my' && styles.tabActive]}
          onPress={() => setActiveTab('my')}
        >
          <Text style={[styles.tabText, activeTab === 'my' && styles.tabTextActive]}>
            My Projects
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'showcase' ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>2000+</Text>
              <Text style={styles.statLabel}>Happy Customers</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>10+</Text>
              <Text style={styles.statLabel}>Years Experience</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>146</Text>
              <Text style={styles.statLabel}>Quality Checks</Text>
            </View>
          </View>

          {/* Gallery Preview */}
          <View style={styles.gallerySection}>
            <Text style={styles.sectionTitle}>Our Recent Work</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.galleryRow}>
                {SHOWCASE_IMAGES.map((image, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.galleryImageContainer}
                    onPress={() => router.push('/(tabs)/gallery')}
                  >
                    <Image source={{ uri: image }} style={styles.galleryImage} />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <TouchableOpacity 
              style={styles.viewGalleryButton}
              onPress={() => router.push('/(tabs)/gallery')}
            >
              <Text style={styles.viewGalleryText}>View Full Gallery</Text>
              <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {/* Client Testimonials */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Customer Reviews</Text>
            <Text style={styles.sectionSubtitle}>What our clients say about us</Text>
          </View>

          {CLIENT_TESTIMONIALS.map((testimonial) => (
            <View key={testimonial.id}>
              {renderTestimonial({ item: testimonial })}
            </View>
          ))}

          {/* Contact CTA */}
          <View style={styles.contactSection}>
            <Text style={styles.contactTitle}>Start Your Project</Text>
            <Text style={styles.contactSubtitle}>
              Transform your space with Lhasa Interiors
            </Text>
            
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => router.push('/book-consultation')}
            >
              <Ionicons name="calendar" size={20} color={COLORS.primary} />
              <Text style={styles.ctaButtonText}>Book Free Consultation</Text>
            </TouchableOpacity>

            <View style={styles.contactInfo}>
              <Ionicons name="call" size={16} color="#fff" />
              <Text style={styles.contactPhone}>+91 8448333561</Text>
            </View>
            <View style={styles.contactInfo}>
              <Ionicons name="mail" size={16} color="#fff" />
              <Text style={styles.contactEmail}>care@lhasainteriors.com</Text>
            </View>
          </View>
        </ScrollView>
      ) : (
        // My Projects Tab
        !isAuthenticated ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="log-in" size={64} color={COLORS.accent} />
            <Text style={styles.emptyText}>Sign in to view your projects</Text>
            <Text style={styles.emptySubtext}>
              Track your consultation requests and project progress
            </Text>
            <TouchableOpacity
              style={styles.signInButton}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <Ionicons name="person" size={20} color="#fff" />
              <Text style={styles.signInButtonText}>Sign In / Sign Up</Text>
            </TouchableOpacity>
          </View>
        ) : loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : consultations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open" size={64} color={COLORS.accent} />
            <Text style={styles.emptyText}>No projects yet</Text>
            <Text style={styles.emptySubtext}>
              Book a consultation to start your interior design journey
            </Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push('/book-consultation')}
            >
              <Text style={styles.primaryButtonText}>Book Consultation</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={consultations}
            renderItem={({ item }) => (
              <View style={styles.myProjectCard}>
                <View style={styles.myProjectHeader}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                      {item.status.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.dateText}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.myProjectTitle}>{item.property_type} - {item.city}</Text>
                <Text style={styles.myProjectRequirements} numberOfLines={2}>
                  {item.requirements}
                </Text>
              </View>
            )}
            keyExtractor={(item) => item.consultation_id}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          />
        )
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.background,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  tabTextActive: {
    color: '#fff',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textLight,
    marginTop: 4,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  gallerySection: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  galleryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  galleryImageContainer: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  galleryImage: {
    width: 120,
    height: 90,
  },
  viewGalleryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 8,
  },
  viewGalleryText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.textLight,
    marginTop: 2,
  },
  testimonialCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
  },
  testimonialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  testimonialMeta: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  testimonialText: {
    fontSize: 14,
    color: COLORS.textLight,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  contactSection: {
    backgroundColor: COLORS.primary,
    margin: 16,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 32,
  },
  contactTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  contactSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 20,
    textAlign: 'center',
  },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 8,
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  ctaButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  contactEmail: {
    color: '#fff',
    fontSize: 14,
  },
  contactPhone: {
    color: '#fff',
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textLight,
    textAlign: 'center',
    marginBottom: 24,
  },
  signInButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 8,
    alignItems: 'center',
    gap: 8,
  },
  signInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  myProjectCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  myProjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  myProjectTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  myProjectRequirements: {
    fontSize: 13,
    color: COLORS.textLight,
    lineHeight: 18,
  },
});
