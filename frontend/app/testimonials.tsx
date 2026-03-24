import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import axios from 'axios';
import { API_URL } from '../lib/api';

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

const PROJECT_TYPES = [
  'Full Home Interior',
  'Modular Kitchen',
  'Bedroom Design',
  'Living Room',
  'Office Interior',
  'Vastu Consultation',
  'Kids Room',
  'Bathroom Design',
  'Other',
];

const STATIC_REVIEWS = [
  {
    review_id: 's1',
    customer_name: 'Priya Sharma',
    location: 'Noida, Sector 150',
    rating: 5,
    review_text:
      'Lhasa Interiors transformed our 3BHK into a dream home! The team was professional, creative, and delivered on time.',
    project_type: 'Full Home Interior',
  },
  {
    review_id: 's2',
    customer_name: 'Rahul Gupta',
    location: 'Greater Noida West',
    rating: 5,
    review_text:
      'Excellent modular kitchen design! They utilized every inch of space perfectly. The quality of materials and finishing is top-notch.',
    project_type: 'Modular Kitchen',
  },
  {
    review_id: 's3',
    customer_name: 'Anusha Reddy',
    location: 'Gurgaon',
    rating: 5,
    review_text:
      'We got our office interiors done by Lhasa and the result exceeded our expectations. Modern, minimalist, and highly functional workspace.',
    project_type: 'Office Interior',
  },
  {
    review_id: 's4',
    customer_name: 'Vikram Singh',
    location: 'Greater Noida',
    rating: 4,
    review_text:
      'Great experience overall. The 3D visualization helped us finalize the design quickly. Minor delays but the end result was fantastic.',
    project_type: 'Bedroom Design',
  },
  {
    review_id: 's5',
    customer_name: 'Meera Joshi',
    location: 'Noida Extension',
    rating: 5,
    review_text:
      'The Vastu consultation was eye-opening! Lhasa made subtle changes that improved the energy flow in our home without major renovations.',
    project_type: 'Vastu Consultation',
  },
];

interface Review {
  review_id: string;
  customer_name: string;
  location?: string;
  rating: number;
  review_text: string;
  project_type: string;
}

const renderStars = (count: number, size = 16) =>
  Array.from({ length: 5 }, (_, i) => (
    <Ionicons
      key={i}
      name={i < count ? 'star' : 'star-outline'}
      size={size}
      color={COLORS.gold}
    />
  ));

export default function TestimonialsScreen() {
  const router = useRouter();
  const { token } = useAuthStore();

  const [reviews, setReviews] = useState<Review[]>(STATIC_REVIEWS);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [usingStatic, setUsingStatic] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [submitting, setSubmitting] = useState(false);

  const [showMyReviews, setShowMyReviews] = useState(false);
  const [myReviews, setMyReviews] = useState<any[]>([]);
  const [loadingMyReviews, setLoadingMyReviews] = useState(false);

  const fetchReviews = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/reviews`);
      if (res.data.reviews?.length > 0) {
        setReviews(res.data.reviews);
        setUsingStatic(false);
      } else {
        setReviews(STATIC_REVIEWS);
        setUsingStatic(true);
      }
    } catch {
      setReviews(STATIC_REVIEWS);
      setUsingStatic(true);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchReviews();
  };

  const fetchMyReviews = async () => {
    if (!token) return;
    setLoadingMyReviews(true);
    try {
      const res = await axios.get(`${API_URL}/api/customer/my-reviews`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMyReviews(res.data.reviews || []);
    } catch {
      setMyReviews([]);
    } finally {
      setLoadingMyReviews(false);
    }
  };

  const openMyReviews = () => {
    setShowMyReviews(true);
    fetchMyReviews();
  };

  const handleSubmitReview = async () => {
    if (!token) {
      Alert.alert('Sign In Required', 'Please sign in to write a review.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/sign-in') },
      ]);
      return;
    }

    if (reviewText.trim().length < 10) {
      Alert.alert('Too Short', 'Please write at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(
        `${API_URL}/api/customer/reviews`,
        { rating, review_text: reviewText.trim(), project_type: projectType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert(
        'Thank You!',
        'Your review has been submitted and will appear after admin approval.'
      );
      setShowModal(false);
      setReviewText('');
      setRating(5);
      setProjectType(PROJECT_TYPES[0]);
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const getStatusColor = (status: string) => {
    if (status === 'approved') return '#4CAF50';
    if (status === 'rejected') return '#F44336';
    return '#FF9800';
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Client Reviews</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {token && (
            <TouchableOpacity style={styles.myReviewsBtn} onPress={openMyReviews}>
              <Ionicons name="list" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.writeBtn}
            onPress={() => {
              if (!token) {
                Alert.alert('Sign In Required', 'Please sign in to write a review.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign In', onPress: () => router.push('/sign-in') },
                ]);
              } else {
                setShowModal(true);
              }
            }}
          >
            <Ionicons name="create-outline" size={18} color={COLORS.white} />
            <Text style={styles.writeBtnText}>Review</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.summarySection}>
          {isLoading ? (
            <ActivityIndicator color={COLORS.primary} size="large" />
          ) : (
            <>
              <Text style={styles.avgRating}>{avgRating}</Text>
              <View style={styles.starsRow}>{renderStars(Math.round(Number(avgRating)))}</View>
              <Text style={styles.totalReviews}>
                Based on {usingStatic ? `${reviews.length}+` : reviews.length} client review
                {reviews.length !== 1 ? 's' : ''}
              </Text>
            </>
          )}
        </View>

        <View style={styles.reviewsList}>
          {reviews.map((review) => (
            <View key={review.review_id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {review.customer_name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.reviewerInfo}>
                  <Text style={styles.reviewerName}>{review.customer_name}</Text>
                  {review.location ? (
                    <Text style={styles.reviewerLocation}>{review.location}</Text>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.ratingBadge,
                    { backgroundColor: review.rating >= 4 ? '#4CAF50' : '#FF9800' },
                  ]}
                >
                  <Text style={styles.ratingBadgeText}>{review.rating}</Text>
                  <Ionicons name="star" size={12} color="#fff" />
                </View>
              </View>
              <View style={styles.projectBadge}>
                <Ionicons name="home" size={12} color={COLORS.primary} />
                <Text style={styles.projectText}>{review.project_type}</Text>
              </View>
              <Text style={styles.reviewText}>{review.review_text}</Text>
            </View>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Write a Review</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Your Rating</Text>
              <View style={styles.starPicker}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <TouchableOpacity key={value} onPress={() => setRating(value)}>
                    <Ionicons
                      name={value <= rating ? 'star' : 'star-outline'}
                      size={36}
                      color={COLORS.gold}
                    />
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Project Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {PROJECT_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.chip, projectType === type && styles.chipActive]}
                    onPress={() => setProjectType(type)}
                  >
                    <Text style={[styles.chipText, projectType === type && styles.chipTextActive]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.fieldLabel}>Your Review</Text>
              <TextInput
                style={styles.textArea}
                value={reviewText}
                onChangeText={setReviewText}
                multiline
                numberOfLines={5}
                placeholder="Share your experience with Lhasa Interiors... (min 10 characters)"
                placeholderTextColor={COLORS.textLight}
                maxLength={1000}
              />
              <Text style={styles.charCount}>{reviewText.length}/1000</Text>

              <TouchableOpacity
                style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
                onPress={handleSubmitReview}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitBtnText}>Submit Review</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showMyReviews} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>My Reviews</Text>
              <TouchableOpacity onPress={() => setShowMyReviews(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {loadingMyReviews ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : myReviews.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="chatbubble-outline" size={40} color="#ccc" />
                <Text style={styles.emptyText}>You haven't submitted any reviews yet.</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {myReviews.map((review) => (
                  <View key={review.review_id} style={styles.myReviewItem}>
                    <View style={styles.myReviewTop}>
                      <View style={styles.starsRow}>{renderStars(review.rating, 14)}</View>
                      <View
                        style={[
                          styles.statusPill,
                          { backgroundColor: getStatusColor(review.status) + '22' },
                        ]}
                      >
                        <Text style={[styles.statusPillText, { color: getStatusColor(review.status) }]}>
                          {review.status.charAt(0).toUpperCase() + review.status.slice(1)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.myReviewProjectType}>{review.project_type}</Text>
                    <Text style={styles.myReviewText}>{review.review_text}</Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
  myReviewsBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  writeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  writeBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  summarySection: {
    alignItems: 'center',
    paddingVertical: 28,
    backgroundColor: COLORS.background,
  },
  avgRating: { fontSize: 48, fontWeight: '800', color: COLORS.primary },
  starsRow: { flexDirection: 'row', gap: 4, marginTop: 4 },
  totalReviews: { fontSize: 14, color: COLORS.textLight, marginTop: 8 },
  reviewsList: { padding: 16 },
  reviewCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  reviewerInfo: { flex: 1, marginLeft: 12 },
  reviewerName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  reviewerLocation: { fontSize: 12, color: COLORS.textLight, marginTop: 1 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 3,
  },
  ratingBadgeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  projectBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 6,
    marginBottom: 10,
  },
  projectText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  reviewText: { fontSize: 14, color: COLORS.textLight, lineHeight: 22 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  starPicker: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    marginBottom: 4,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.textLight },
  chipTextActive: { color: COLORS.white, fontWeight: '600' },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 120,
    textAlignVertical: 'top',
    backgroundColor: COLORS.background,
  },
  charCount: {
    fontSize: 11,
    color: COLORS.textLight,
    textAlign: 'right',
    marginTop: 4,
    marginBottom: 16,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  submitBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: COLORS.textLight, fontSize: 14, marginTop: 12, textAlign: 'center' },
  myReviewItem: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  myReviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  statusPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  myReviewProjectType: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginBottom: 6 },
  myReviewText: { fontSize: 13, color: COLORS.textLight, lineHeight: 20 },
});
