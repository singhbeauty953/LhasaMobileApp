import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import axios from 'axios';
import { API_URL } from '../lib/api';

interface DashboardStats {
  total_users: number;
  total_customers: number;
  total_workers: number;
  total_admins: number;
  total_quotations: number;
  pending_quotations: number;
  approved_quotations: number;
  rejected_quotations: number;
  total_consultations: number;
  pending_consultations: number;
  total_revenue: number;
  monthly_quotations: number;
  total_leads: number;
  new_leads: number;
}

interface Quotation {
  quotation_id: string;
  name: string;
  phone: string;
  email?: string;
  mode: string;
  property_type?: string;
  design_type?: string;
  square_feet?: number;
  total: number;
  adjusted_total?: number;
  final_amount?: number;
  discount_percent?: number;
  status: string;
  admin_notes?: string;
  created_at: string;
}

interface Lead {
  lead_id: string;
  name: string;
  phone: string;
  source: string;
  status: string;
  quotation_submitted: boolean;
  admin_notes?: string;
  created_at: string;
}

interface AdminUser {
  user_id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'worker' | 'admin';
  is_super_admin?: boolean;
}

interface AdminReview {
  review_id: string;
  customer_name: string;
  rating: number;
  review_text: string;
  project_type: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

type TabType = 'dashboard' | 'quotations' | 'leads' | 'users' | 'reviews';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [reviewFilter, setReviewFilter] = useState<string>('pending');

  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [showQuotationModal, setShowQuotationModal] = useState(false);
  const [adjustedAmount, setAdjustedAmount] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const headers = { Authorization: `Bearer ${token}` };
  const isSuperAdmin = !!user?.is_super_admin;

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/dashboard/stats`, { headers });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchQuotations = async () => {
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const response = await axios.get(`${API_URL}/api/admin/quotations`, { headers, params });
      setQuotations(response.data.quotations || []);
    } catch (error) {
      console.error('Error fetching quotations:', error);
    }
  };

  const fetchLeads = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/leads`, { headers });
      setLeads(response.data.leads || []);
    } catch (error) {
      console.error('Error fetching leads:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/users`, { headers });
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/reviews`, { headers });
      setReviews(response.data.reviews || []);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchStats(), fetchQuotations(), fetchLeads(), fetchUsers(), fetchReviews()]);
    setIsLoading(false);
    setRefreshing(false);
  }, [statusFilter]);

  useEffect(() => {
    if (user?.role !== 'admin') {
      router.replace('/(tabs)/home');
      return;
    }
    fetchData();
  }, [user, statusFilter, fetchData, router]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleApproveQuotation = async (quotationId: string, finalAmount?: number) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/quotations/${quotationId}/approve`,
        { final_amount: finalAmount, admin_notes: adminNotes },
        { headers }
      );
      Alert.alert('Success', 'Quotation approved');
      setShowQuotationModal(false);
      fetchQuotations();
      fetchStats();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to approve');
    }
  };

  const handleRejectQuotation = async (quotationId: string) => {
    Alert.alert('Reject Quotation', 'Are you sure you want to reject this quotation?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          try {
            await axios.post(
              `${API_URL}/api/admin/quotations/${quotationId}/reject`,
              { reason: adminNotes },
              { headers }
            );
            Alert.alert('Success', 'Quotation rejected');
            setShowQuotationModal(false);
            fetchQuotations();
            fetchStats();
          } catch (error: any) {
            Alert.alert('Error', error.response?.data?.detail || 'Failed to reject');
          }
        },
      },
    ]);
  };

  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    try {
      await axios.put(`${API_URL}/api/admin/users/${userId}`, { role: newRole }, { headers });
      Alert.alert('Success', 'User role updated');
      fetchUsers();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to update');
    }
  };

  const handleDeleteUser = (userId: string, userName: string) => {
    Alert.alert(
      'Delete User',
      `Are you sure you want to delete "${userName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await axios.delete(`${API_URL}/api/admin/users/${userId}`, { headers });
              Alert.alert('Success', 'User has been deleted');
              fetchUsers();
              fetchStats();
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.detail || 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  const handleUpdateLeadStatus = async (leadId: string, newStatus: string) => {
    try {
      await axios.put(`${API_URL}/api/admin/leads/${leadId}/status`, { status: newStatus }, { headers });
      fetchLeads();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to update lead');
    }
  };

  const handleApproveReview = async (reviewId: string) => {
    try {
      await axios.put(`${API_URL}/api/admin/reviews/${reviewId}/approve`, {}, { headers });
      fetchReviews();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to approve review');
    }
  };

  const handleRejectReview = async (reviewId: string) => {
    try {
      await axios.put(`${API_URL}/api/admin/reviews/${reviewId}/reject`, {}, { headers });
      fetchReviews();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to reject review');
    }
  };

  const handleDeleteReview = (reviewId: string) => {
    Alert.alert('Delete Review', 'Permanently delete this review?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${API_URL}/api/admin/reviews/${reviewId}`, { headers });
            fetchReviews();
          } catch (error: any) {
            Alert.alert('Error', error.response?.data?.detail || 'Failed to delete review');
          }
        },
      },
    ]);
  };

  const getLeadStatusColor = (status: string) => {
    switch (status) {
      case 'contacted':
        return '#4CAF50';
      case 'converted':
        return '#2196F3';
      case 'lost':
        return '#F44336';
      default:
        return '#FF9800';
    }
  };

  const getQuotationStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#4CAF50';
      case 'rejected':
        return '#F44336';
      case 'under_review':
        return '#FF9800';
      default:
        return '#9E9E9E';
    }
  };

  const getReviewStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#4CAF50';
      case 'rejected':
        return '#F44336';
      default:
        return '#FF9800';
    }
  };

  const openQuotationModal = (quotation: Quotation) => {
    setSelectedQuotation(quotation);
    setAdjustedAmount(quotation.adjusted_total?.toString() || quotation.total.toString());
    setAdminNotes(quotation.admin_notes || '');
    setShowQuotationModal(true);
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

  if (user?.role !== 'admin') return null;

  const renderDashboard = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7B2D8E']} />}
    >
      {isLoading ? (
        <ActivityIndicator size="large" color="#7B2D8E" style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={styles.statsGrid}>
            <TouchableOpacity style={[styles.statCard, { backgroundColor: '#E3F2FD' }]} onPress={() => setActiveTab('users')}>
              <Ionicons name="people" size={28} color="#1976D2" />
              <Text style={styles.statValue}>{stats?.total_users || 0}</Text>
              <Text style={styles.statLabel}>Total Users</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.statCard, { backgroundColor: '#F3E5F5' }]} onPress={() => setActiveTab('quotations')}>
              <Ionicons name="calculator" size={28} color="#7B2D8E" />
              <Text style={styles.statValue}>{stats?.total_quotations || 0}</Text>
              <Text style={styles.statLabel}>Quotations</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.statCard, { backgroundColor: '#FFF3E0' }]}
              onPress={() => {
                setStatusFilter('pending');
                setActiveTab('quotations');
              }}
            >
              <Ionicons name="time" size={28} color="#F57C00" />
              <Text style={styles.statValue}>{stats?.pending_quotations || 0}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.statCard, { backgroundColor: '#E8F5E9' }]}
              onPress={() => {
                setStatusFilter('approved');
                setActiveTab('quotations');
              }}
            >
              <Ionicons name="checkmark-circle" size={28} color="#388E3C" />
              <Text style={styles.statValue}>{stats?.approved_quotations || 0}</Text>
              <Text style={styles.statLabel}>Approved</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.statCard, { backgroundColor: '#FFF8E1' }]} onPress={() => setActiveTab('leads')}>
              <Ionicons name="person-add" size={28} color="#F9A825" />
              <Text style={styles.statValue}>{stats?.total_leads || 0}</Text>
              <Text style={styles.statLabel}>Leads</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.statCard, { backgroundColor: '#FFEBEE' }]} onPress={() => setActiveTab('reviews')}>
              <Ionicons name="star" size={28} color="#E53935" />
              <Text style={styles.statValue}>{reviews.filter((r) => r.status === 'pending').length}</Text>
              <Text style={styles.statLabel}>Pending Reviews</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.revenueCard}>
            <View style={styles.revenueHeader}>
              <Ionicons name="wallet" size={24} color="#7B2D8E" />
              <Text style={styles.revenueTitle}>Total Revenue</Text>
            </View>
            <Text style={styles.revenueAmount}>{formatCurrency(stats?.total_revenue || 0)}</Text>
            <Text style={styles.revenueSubtext}>From approved quotations</Text>
          </View>

          <View style={styles.quickStats}>
            <View style={styles.quickStatItem}>
              <Text style={styles.quickStatValue}>{stats?.total_customers || 0}</Text>
              <Text style={styles.quickStatLabel}>Customers</Text>
            </View>
            <View style={styles.quickStatDivider} />
            <View style={styles.quickStatItem}>
              <Text style={styles.quickStatValue}>{stats?.total_workers || 0}</Text>
              <Text style={styles.quickStatLabel}>Workers</Text>
            </View>
            <View style={styles.quickStatDivider} />
            <View style={styles.quickStatItem}>
              <Text style={styles.quickStatValue}>{stats?.monthly_quotations || 0}</Text>
              <Text style={styles.quickStatLabel}>This Month</Text>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );

  const renderQuotations = () => (
    <View style={styles.tabContent}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterRow}
      >
        {[
          { value: 'all', label: 'All' },
          { value: 'pending', label: 'Pending' },
          { value: 'under_review', label: 'Under Review' },
          { value: 'approved', label: 'Approved' },
          { value: 'rejected', label: 'Rejected' },
        ].map((filter) => (
          <TouchableOpacity
            key={filter.value}
            style={[styles.filterChip, statusFilter === filter.value && styles.filterChipActive]}
            onPress={() => setStatusFilter(filter.value)}
            activeOpacity={0.8}
          >
            <Text
              numberOfLines={1}
              style={[styles.filterChipText, statusFilter === filter.value && styles.filterChipTextActive]}
            >
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7B2D8E']} />}>
        {quotations.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={48} color="#ccc" />
            <Text style={styles.emptyStateText}>No quotations found</Text>
          </View>
        ) : (
          quotations.map((q) => (
            <TouchableOpacity key={q.quotation_id} style={styles.quotationCard} onPress={() => openQuotationModal(q)}>
              <View style={styles.quotationHeader}>
                <Text style={styles.quotationName}>{q.name}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getQuotationStatusColor(q.status) }]}>
                  <Text style={styles.statusText}>{q.status}</Text>
                </View>
              </View>
              <Text style={styles.quotationPhone}>{q.phone}</Text>
              <View style={styles.quotationDetails}>
                <Text style={styles.quotationMode}>{q.mode}</Text>
                <Text style={styles.quotationAmount}>{formatCurrency(q.final_amount || q.total)}</Text>
              </View>
              <Text style={styles.quotationDate}>
                {new Date(q.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );

  const renderLeads = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7B2D8E']} />}
    >
      {leads.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="person-add-outline" size={48} color="#ccc" />
          <Text style={styles.emptyStateText}>No leads yet</Text>
        </View>
      ) : (
        leads.map((lead) => (
          <View key={lead.lead_id} style={styles.leadCard}>
            <View style={styles.leadHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.leadName}>{lead.name}</Text>
                <Text style={styles.leadPhone}>{lead.phone}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getLeadStatusColor(lead.status) }]}>
                <Text style={styles.statusText}>{lead.status}</Text>
              </View>
            </View>
            <View style={styles.leadMeta}>
              <Text style={styles.leadSource}>Source: {lead.source?.replace('_', ' ') || 'Unknown'}</Text>
              <Text style={styles.leadDate}>
                {new Date(lead.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
            {lead.quotation_submitted && (
              <View style={styles.leadConverted}>
                <Ionicons name="checkmark-circle" size={14} color="#4CAF50" />
                <Text style={styles.leadConvertedText}>Quotation Submitted</Text>
              </View>
            )}
            <View style={styles.leadActions}>
              {['new', 'contacted', 'converted', 'lost'].map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.leadActionBtn,
                    lead.status === status && {
                      backgroundColor: getLeadStatusColor(status),
                      borderColor: getLeadStatusColor(status),
                    },
                  ]}
                  onPress={() => handleUpdateLeadStatus(lead.lead_id, status)}
                >
                  <Text style={[styles.leadActionText, lead.status === status && { color: '#fff' }]}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );

  const renderUsers = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7B2D8E']} />}
    >
      {users.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={48} color="#ccc" />
          <Text style={styles.emptyStateText}>No users found</Text>
        </View>
      ) : (
        users.map((u) => (
          <View key={u.user_id} style={styles.userCard}>
            <View style={styles.userInfo}>
              <View style={styles.userAvatar}>
                <Ionicons name="person" size={24} color="#666" />
              </View>
              <View style={styles.userDetails}>
                <Text style={styles.userNameText}>{u.name}</Text>
                <Text style={styles.userEmail}>{u.email}</Text>
                <Text style={styles.userPhone}>{u.phone || 'No phone'}</Text>
                {u.is_super_admin && <Text style={styles.superAdminBadge}>Super Admin</Text>}
              </View>
            </View>
            <View style={styles.userActions}>
              <TouchableOpacity
                style={[styles.roleButton, u.role === 'customer' && styles.roleButtonActive]}
                onPress={() => handleUpdateUserRole(u.user_id, 'customer')}
                disabled={u.is_super_admin}
              >
                <Text style={[styles.roleButtonText, u.role === 'customer' && styles.roleButtonTextActive]}>
                  Customer
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.roleButton, u.role === 'worker' && styles.roleButtonActive]}
                onPress={() => handleUpdateUserRole(u.user_id, 'worker')}
                disabled={u.is_super_admin}
              >
                <Text style={[styles.roleButtonText, u.role === 'worker' && styles.roleButtonTextActive]}>
                  Worker
                </Text>
              </TouchableOpacity>
              {isSuperAdmin && (
                <TouchableOpacity
                  style={[styles.roleButton, u.role === 'admin' && styles.roleButtonActive]}
                  onPress={() => handleUpdateUserRole(u.user_id, 'admin')}
                  disabled={u.is_super_admin}
                >
                  <Text style={[styles.roleButtonText, u.role === 'admin' && styles.roleButtonTextActive]}>
                    Admin
                </Text>
                </TouchableOpacity>
              )}
              {!u.is_super_admin && (isSuperAdmin || u.role !== 'admin') && (
                <TouchableOpacity style={styles.deleteUserButton} onPress={() => handleDeleteUser(u.user_id, u.name)}>
                  <Ionicons name="trash-outline" size={18} color="#fff" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );

  const renderReviews = () => {
    const filteredReviews =
      reviewFilter === 'all' ? reviews : reviews.filter((review) => review.status === reviewFilter);

    return (
      <ScrollView
        contentContainerStyle={styles.tabContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7B2D8E']} />}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
          {['pending', 'approved', 'rejected', 'all'].map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[styles.filterChip, reviewFilter === filter && styles.filterChipActive]}
              onPress={() => setReviewFilter(filter)}
            >
              <Text
                numberOfLines={1}
                style={[styles.filterChipText, reviewFilter === filter && styles.filterChipTextActive]}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {filteredReviews.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-outline" size={48} color="#ccc" />
            <Text style={styles.emptyStateText}>No {reviewFilter} reviews</Text>
          </View>
        ) : (
          filteredReviews.map((review) => (
            <View key={review.review_id} style={styles.reviewCard}>
              <View style={styles.reviewCardHeader}>
                <View style={styles.reviewReviewerBlock}>
                  <View style={styles.reviewAvatar}>
                    <Text style={styles.reviewAvatarText}>
                      {review.customer_name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.reviewMeta}>
                    <Text style={styles.reviewerName}>{review.customer_name}</Text>
                    <Text style={styles.reviewProjectType}>{review.project_type}</Text>
                    <Text style={styles.reviewDate}>
                      {new Date(review.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.reviewStatusBadge,
                    { backgroundColor: getReviewStatusColor(review.status) },
                  ]}
                >
                  <Text style={styles.reviewStatusText}>{review.status.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.reviewStars}>
                {Array.from({ length: 5 }, (_, index) => (
                  <Ionicons
                    key={index}
                    name={index < review.rating ? 'star' : 'star-outline'}
                    size={14}
                    color="#C9A961"
                  />
                ))}
                <Text style={styles.reviewRatingText}>{review.rating.toFixed(1)} / 5</Text>
              </View>

              <View style={styles.reviewBody}>
                <Text style={styles.reviewText}>{review.review_text}</Text>
              </View>

              <View style={styles.reviewActions}>
                {review.status !== 'approved' && (
                  <TouchableOpacity
                    style={[styles.reviewActionBtn, styles.reviewApproveBtn]}
                    onPress={() => handleApproveReview(review.review_id)}
                  >
                    <Ionicons name="checkmark" size={16} color="#fff" />
                    <Text style={styles.reviewActionText}>Approve</Text>
                  </TouchableOpacity>
                )}
                {review.status !== 'rejected' && (
                  <TouchableOpacity
                    style={[styles.reviewActionBtn, styles.reviewRejectBtn]}
                    onPress={() => handleRejectReview(review.review_id)}
                  >
                    <Ionicons name="close" size={16} color="#fff" />
                    <Text style={styles.reviewActionText}>Reject</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.reviewActionBtn, styles.reviewDeleteBtn]}
                  onPress={() => handleDeleteReview(review.review_id)}
                >
                  <Ionicons name="trash-outline" size={16} color="#fff" />
                  <Text style={styles.reviewActionText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Admin Dashboard</Text>
          <Text style={styles.userName}>{user?.name}</Text>
          {isSuperAdmin && <Text style={styles.superAdminHeader}>Super Admin</Text>}
        </View>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabBar}>
        {[
          { key: 'dashboard', icon: 'analytics', label: 'Dashboard' },
          { key: 'quotations', icon: 'document-text', label: 'Quotations' },
          { key: 'leads', icon: 'person-add', label: 'Leads' },
          { key: 'users', icon: 'people', label: 'Users' },
          { key: 'reviews', icon: 'star', label: 'Reviews' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key as TabType)}
          >
            <Ionicons
              name={tab.icon as any}
              size={18}
              color={activeTab === tab.key ? '#7B2D8E' : '#999'}
            />
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'quotations' && renderQuotations()}
      {activeTab === 'leads' && renderLeads()}
      {activeTab === 'users' && renderUsers()}
      {activeTab === 'reviews' && renderReviews()}

      <Modal visible={showQuotationModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Quotation Details</Text>
              <TouchableOpacity onPress={() => setShowQuotationModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {selectedQuotation && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Customer</Text>
                  <Text style={styles.modalValue}>{selectedQuotation.name}</Text>
                  <Text style={styles.modalSubvalue}>{selectedQuotation.phone}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Type</Text>
                  <Text style={styles.modalValue}>{selectedQuotation.mode}</Text>
                  {selectedQuotation.property_type && (
                    <Text style={styles.modalSubvalue}>{selectedQuotation.property_type}</Text>
                  )}
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Original Amount</Text>
                  <Text style={styles.modalValue}>{formatCurrency(selectedQuotation.total)}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Adjusted Amount</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={adjustedAmount}
                    onChangeText={setAdjustedAmount}
                    keyboardType="numeric"
                    placeholder="Enter adjusted amount"
                  />
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Admin Notes</Text>
                  <TextInput
                    style={[styles.modalInput, styles.modalTextArea]}
                    value={adminNotes}
                    onChangeText={setAdminNotes}
                    multiline
                    numberOfLines={3}
                    placeholder="Add notes..."
                  />
                </View>

                {selectedQuotation.status === 'pending' || selectedQuotation.status === 'under_review' ? (
                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.approveButton]}
                      onPress={() =>
                        handleApproveQuotation(selectedQuotation.quotation_id, parseInt(adjustedAmount, 10))
                      }
                    >
                      <Ionicons name="checkmark" size={20} color="#fff" />
                      <Text style={styles.modalButtonText}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.rejectButton]}
                      onPress={() => handleRejectQuotation(selectedQuotation.quotation_id)}
                    >
                      <Ionicons name="close" size={20} color="#fff" />
                      <Text style={styles.modalButtonText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: getQuotationStatusColor(selectedQuotation.status),
                        alignSelf: 'center',
                        marginTop: 16,
                      },
                    ]}
                  >
                    <Text style={styles.statusText}>{selectedQuotation.status.toUpperCase()}</Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FA' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE7F2',
  },
  greeting: { fontSize: 12, color: '#7A7287' },
  userName: { fontSize: 20, fontWeight: '700', color: '#2F2540' },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3EFF8',
    borderWidth: 1,
    borderColor: '#E7DEEF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE7F2',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E4DCEE',
    backgroundColor: '#F8F5FB',
    marginHorizontal: 3,
  },
  tabActive: { backgroundColor: '#F2EAF8', borderColor: '#7B2D8E' },
  tabLabel: { fontSize: 10, color: '#7A7287', fontWeight: '500' },
  tabLabelActive: { color: '#7B2D8E', fontWeight: '600' },
  tabContent: { flexGrow: 1, padding: 14, paddingBottom: 40 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E9E3F2',
    shadowColor: '#1E102C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  statValue: { fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 8 },
  statLabel: { fontSize: 11, color: '#666', marginTop: 4 },
  revenueCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 14,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#7B2D8E',
    borderWidth: 1,
    borderTopColor: '#ECE3F4',
    borderRightColor: '#ECE3F4',
    borderBottomColor: '#ECE3F4',
    shadowColor: '#1E102C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  revenueHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  revenueTitle: { fontSize: 14, color: '#666' },
  revenueAmount: { fontSize: 32, fontWeight: 'bold', color: '#7B2D8E' },
  revenueSubtext: { fontSize: 12, color: '#999', marginTop: 4 },
  quickStats: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ECE3F4',
  },
  quickStatItem: { flex: 1, alignItems: 'center' },
  quickStatValue: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  quickStatLabel: { fontSize: 11, color: '#666', marginTop: 4 },
  quickStatDivider: { width: 1, backgroundColor: '#eee', marginHorizontal: 16 },
  filterContainer: { marginBottom: 8 },
  filterRow: { paddingRight: 8, alignItems: 'center' },
  filterChip: {
    maxHeight: 35,
    minWidth: 80,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minHeight: 22,
    borderRadius: 999,
    backgroundColor: '#fff',
    marginRight: 5,
    borderWidth: 1,
    borderColor: '#E4DCEE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipActive: { backgroundColor: '#7B2D8E', borderColor: '#7B2D8E' },
  filterChipText: { fontSize: 9, color: '#666', textAlign: 'center' },
  filterChipTextActive: { color: '#fff', fontWeight: '600' },
  quotationCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ECE3F4',
    shadowColor: '#1E102C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  quotationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  quotationName: { fontSize: 16, fontWeight: '600', color: '#333' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  quotationPhone: { fontSize: 13, color: '#666', marginBottom: 8 },
  quotationDetails: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quotationMode: { fontSize: 12, color: '#999', textTransform: 'capitalize' },
  quotationAmount: { fontSize: 16, fontWeight: 'bold', color: '#7B2D8E' },
  quotationDate: { fontSize: 11, color: '#999', marginTop: 8 },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyStateText: { fontSize: 14, color: '#999', marginTop: 12 },
  userCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ECE3F4',
  },
  userInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userDetails: { flex: 1 },
  userNameText: { fontSize: 16, fontWeight: '600', color: '#333' },
  userEmail: { fontSize: 13, color: '#666' },
  userPhone: { fontSize: 12, color: '#999' },
  superAdminBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#FFF3E0',
    color: '#E65100',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  userActions: { flexDirection: 'row', gap: 8 },
  roleButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  roleButtonActive: { backgroundColor: '#7B2D8E', borderColor: '#7B2D8E' },
  roleButtonText: { fontSize: 11, color: '#666' },
  roleButtonTextActive: { color: '#fff', fontWeight: '600' },
  deleteUserButton: {
    backgroundColor: '#F44336',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  superAdminHeader: {
    marginTop: 4,
    color: '#E65100',
    fontSize: 12,
    fontWeight: '700',
  },
  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EEE7F5',
    shadowColor: '#1E102C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  reviewCardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  reviewReviewerBlock: { flexDirection: 'row', flex: 1, marginRight: 10, minWidth: 0 },
  reviewAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F2EAF8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reviewAvatarText: { color: '#7B2D8E', fontSize: 16, fontWeight: '700' },
  reviewMeta: { flex: 1, minWidth: 0 },
  reviewerName: { fontSize: 15, fontWeight: '700', color: '#2F2540', flexShrink: 1 },
  reviewProjectType: { fontSize: 12, color: '#7B2D8E', marginTop: 2, fontWeight: '600', flexShrink: 1 },
  reviewDate: { fontSize: 11, color: '#8A8297', marginTop: 4 },
  reviewStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    maxWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  reviewStatusText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  reviewStars: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 12 },
  reviewRatingText: { marginLeft: 8, fontSize: 12, fontWeight: '600', color: '#6C6580' },
  reviewBody: {
    backgroundColor: '#FAF8FC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EFE8F6',
    marginBottom: 12,
  },
  reviewText: { fontSize: 13, color: '#5E576B', lineHeight: 21 },
  reviewActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'flex-start' },
  reviewActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    width: '31%',
    minWidth: 92,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  reviewApproveBtn: { backgroundColor: '#2E7D32' },
  reviewRejectBtn: { backgroundColor: '#EF8A17' },
  reviewDeleteBtn: { backgroundColor: '#D84343' },
  reviewActionText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalBody: { padding: 16 },
  modalSection: { marginBottom: 16 },
  modalLabel: { fontSize: 12, color: '#666', marginBottom: 4 },
  modalValue: { fontSize: 16, fontWeight: '600', color: '#333' },
  modalSubvalue: { fontSize: 14, color: '#666' },
  modalInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  modalTextArea: { height: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 16, marginBottom: 32 },
  modalButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  approveButton: { backgroundColor: '#4CAF50' },
  rejectButton: { backgroundColor: '#F44336' },
  modalButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  leadCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ECE3F4',
  },
  leadHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  leadName: { fontSize: 16, fontWeight: '600', color: '#333' },
  leadPhone: { fontSize: 14, color: '#666', marginTop: 2 },
  leadMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  leadSource: { fontSize: 12, color: '#999', textTransform: 'capitalize' },
  leadDate: { fontSize: 11, color: '#999' },
  leadConverted: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  leadConvertedText: { fontSize: 12, color: '#4CAF50', fontWeight: '500' },
  leadActions: { flexDirection: 'row', gap: 6, marginTop: 4 },
  leadActionBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  leadActionText: { fontSize: 10, color: '#666', fontWeight: '500' },
});
