import { useState, useEffect } from 'react';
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
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import axios from 'axios';
import { API_URL } from '../lib/api';

interface Quotation {
  quotation_id: string;
  name: string;
  phone: string;
  mode: string;
  property_type?: string;
  design_type?: string;
  square_feet?: number;
  total: number;
  adjusted_total?: number;
  final_amount?: number;
  status: string;
  admin_notes?: string;
  created_at: string;
}

interface Project {
  project_id: string;
  unit_number: string;
  block?: string;
  address: string;
  status: string;
  completion_percentage: number;
  progress_photos: { url: string; description: string }[];
  total_amount: number;
  created_at: string;
}

type TabType = 'quotations' | 'projects';

export default function CustomerDashboard() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabType>('quotations');
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Modal states
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [showQuotationModal, setShowQuotationModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  
  // Approval form
  const [unitNumber, setUnitNumber] = useState('');
  const [block, setBlock] = useState('');
  const [address, setAddress] = useState('');
  const [approvalNotes, setApprovalNotes] = useState('');
  
  // Enquiry form
  const [enquiryMessage, setEnquiryMessage] = useState('');

  const headers = { Authorization: `Bearer ${token}` };

  const fetchQuotations = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/customer/my-quotations`, { headers });
      setQuotations(response.data.quotations || []);
    } catch (error) {
      console.error('Error fetching quotations:', error);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/customer/my-projects`, { headers });
      setProjects(response.data.projects || []);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const fetchData = async () => {
    setIsLoading(true);
    await Promise.all([fetchQuotations(), fetchProjects()]);
    setIsLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    // Delay navigation to avoid "navigate before mounting" error
    const checkAuth = () => {
      if (!user || user.role === 'worker') {
        setTimeout(() => router.replace('/(tabs)/home'), 0);
        return;
      }
      fetchData();
    };
    checkAuth();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleApproveQuotation = async () => {
    if (!unitNumber || !address) {
      Alert.alert('Error', 'Please fill in unit number and address');
      return;
    }

    try {
      await axios.post(
        `${API_URL}/api/customer/approve-quotation`,
        {
          quotation_id: selectedQuotation?.quotation_id,
          unit_number: unitNumber,
          block,
          address,
          notes: approvalNotes,
        },
        { headers }
      );

      Alert.alert('Success', 'Quotation approved! Project has been created.', [
        { text: 'OK', onPress: () => {
          setShowApprovalModal(false);
          setShowQuotationModal(false);
          setUnitNumber('');
          setBlock('');
          setAddress('');
          setApprovalNotes('');
          fetchData();
        }}
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to approve');
    }
  };

  const handleRequestReview = async () => {
    if (!enquiryMessage.trim()) {
      Alert.alert('Error', 'Please enter your message');
      return;
    }

    try {
      await axios.post(
        `${API_URL}/api/customer/request-review`,
        null,
        { 
          headers,
          params: {
            quotation_id: selectedQuotation?.quotation_id,
            message: enquiryMessage,
          }
        }
      );

      Alert.alert('Success', 'Review request submitted', [
        { text: 'OK', onPress: () => {
          setEnquiryMessage('');
          setShowQuotationModal(false);
          fetchData();
        }}
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return '#4CAF50';
      case 'project_created': return '#2196F3';
      case 'rejected': return '#F44336';
      case 'under_review': return '#FF9800';
      case 'completed': return '#4CAF50';
      case 'in_progress': return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

  const openQuotationModal = (quotation: Quotation) => {
    setSelectedQuotation(quotation);
    setShowQuotationModal(true);
  };

  const openProjectModal = (project: Project) => {
    setSelectedProject(project);
    setShowProjectModal(true);
  };

  if (!user || user.role === 'worker') return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>My Dashboard</Text>
          <Text style={styles.userName}>{user?.name}</Text>
        </View>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'quotations' && styles.tabActive]}
          onPress={() => setActiveTab('quotations')}
        >
          <Ionicons name="document-text" size={20} color={activeTab === 'quotations' ? '#7B2D8E' : '#999'} />
          <Text style={[styles.tabLabel, activeTab === 'quotations' && styles.tabLabelActive]}>
            Quotations ({quotations.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'projects' && styles.tabActive]}
          onPress={() => setActiveTab('projects')}
        >
          <Ionicons name="construct" size={20} color={activeTab === 'projects' ? '#7B2D8E' : '#999'} />
          <Text style={[styles.tabLabel, activeTab === 'projects' && styles.tabLabelActive]}>
            Projects ({projects.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7B2D8E']} />}
      >
        {isLoading ? (
          <ActivityIndicator size="large" color="#7B2D8E" style={{ marginTop: 40 }} />
        ) : activeTab === 'quotations' ? (
          quotations.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={64} color="#ccc" />
              <Text style={styles.emptyStateText}>No quotations yet</Text>
              <TouchableOpacity
                style={styles.emptyStateButton}
                onPress={() => router.push('/quotation-calculator')}
              >
                <Text style={styles.emptyStateButtonText}>Get a Quote</Text>
              </TouchableOpacity>
            </View>
          ) : (
            quotations.map((q) => (
              <TouchableOpacity
                key={q.quotation_id}
                style={styles.card}
                onPress={() => openQuotationModal(q)}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{q.mode === 'full_design' ? 'Full Design' : 'Individual Services'}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(q.status) }]}>
                    <Text style={styles.statusText}>{q.status.replace('_', ' ')}</Text>
                  </View>
                </View>
                {q.property_type && <Text style={styles.cardSubtitle}>{q.property_type}</Text>}
                <View style={styles.cardFooter}>
                  <Text style={styles.cardAmount}>{formatCurrency(q.final_amount || q.total)}</Text>
                  <Text style={styles.cardDate}>
                    {new Date(q.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )
        ) : (
          projects.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="construct-outline" size={64} color="#ccc" />
              <Text style={styles.emptyStateText}>No active projects</Text>
              <Text style={styles.emptyStateSubtext}>Approve a quotation to start a project</Text>
            </View>
          ) : (
            projects.map((p) => (
              <TouchableOpacity
                key={p.project_id}
                style={styles.projectCard}
                onPress={() => openProjectModal(p)}
              >
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.cardTitle}>Unit {p.unit_number}</Text>
                    {p.block && <Text style={styles.cardSubtitle}>Block {p.block}</Text>}
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(p.status) }]}>
                    <Text style={styles.statusText}>{p.status.replace('_', ' ')}</Text>
                  </View>
                </View>
                <Text style={styles.addressText} numberOfLines={2}>{p.address}</Text>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${p.completion_percentage}%` }]} />
                  </View>
                  <Text style={styles.progressText}>{p.completion_percentage}%</Text>
                </View>
                {p.progress_photos.length > 0 && (
                  <View style={styles.photosPreview}>
                    <Ionicons name="images" size={16} color="#666" />
                    <Text style={styles.photosCount}>{p.progress_photos.length} photos</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))
          )
        )}
      </ScrollView>

      {/* Quotation Detail Modal */}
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
                {/* View-Only Notice */}
                <View style={styles.viewOnlyNotice}>
                  <Ionicons name="eye-outline" size={18} color="#7B2D8E" />
                  <Text style={styles.viewOnlyText}>View-only quotation</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Type</Text>
                  <Text style={styles.detailValue}>
                    {selectedQuotation.mode === 'full_design' ? 'Full Design' : 'Individual Services'}
                  </Text>
                </View>
                {selectedQuotation.property_type && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Property</Text>
                    <Text style={styles.detailValue}>{selectedQuotation.property_type}</Text>
                  </View>
                )}
                {selectedQuotation.square_feet && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Area</Text>
                    <Text style={styles.detailValue}>{selectedQuotation.square_feet} sq.ft</Text>
                  </View>
                )}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Original Amount</Text>
                  <Text style={styles.detailValue}>{formatCurrency(selectedQuotation.total)}</Text>
                </View>
                {selectedQuotation.final_amount && selectedQuotation.final_amount !== selectedQuotation.total && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Final Amount</Text>
                    <Text style={[styles.detailValue, { color: '#4CAF50' }]}>
                      {formatCurrency(selectedQuotation.final_amount)}
                    </Text>
                  </View>
                )}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedQuotation.status) }]}>
                    <Text style={styles.statusText}>{selectedQuotation.status.replace('_', ' ')}</Text>
                  </View>
                </View>

                {selectedQuotation.admin_notes && (
                  <View style={styles.notesSection}>
                    <Text style={styles.notesLabel}>Admin Notes:</Text>
                    <Text style={styles.notesText}>{selectedQuotation.admin_notes}</Text>
                  </View>
                )}

                {/* Terms & Conditions Disclaimer */}
                <View style={styles.disclaimerSection}>
                  <View style={styles.disclaimerHeader}>
                    <Ionicons name="information-circle" size={24} color="#7B2D8E" />
                    <Text style={styles.disclaimerTitle}>Terms & Conditions</Text>
                  </View>
                  <View style={styles.disclaimerContent}>
                    <View style={styles.disclaimerItem}>
                      <Ionicons name="alert-circle-outline" size={18} color="#FF9800" />
                      <Text style={styles.disclaimerText}>
                        Any changes in design after approval will incur additional charges
                      </Text>
                    </View>
                    <View style={styles.disclaimerItem}>
                      <Ionicons name="add-circle-outline" size={18} color="#FF9800" />
                      <Text style={styles.disclaimerText}>
                        Additional items or scope changes will be billed separately
                      </Text>
                    </View>
                    <View style={styles.disclaimerItem}>
                      <Ionicons name="time-outline" size={18} color="#FF9800" />
                      <Text style={styles.disclaimerText}>
                        Timeline may vary based on material availability and site conditions
                      </Text>
                    </View>
                    <View style={styles.disclaimerItem}>
                      <Ionicons name="document-text-outline" size={18} color="#FF9800" />
                      <Text style={styles.disclaimerText}>
                        This quotation is valid for 30 days from the date of issue
                      </Text>
                    </View>
                  </View>
                  <View style={styles.disclaimerFooter}>
                    <Ionicons name="shield-checkmark" size={16} color="#4CAF50" />
                    <Text style={styles.disclaimerFooterText}>
                      By proceeding, you agree to our terms and conditions
                    </Text>
                  </View>
                </View>

                {/* Actions based on status */}
                {selectedQuotation.status === 'approved' && (
                  <TouchableOpacity
                    style={styles.approveButton}
                    onPress={() => setShowApprovalModal(true)}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                    <Text style={styles.approveButtonText}>Approve & Start Project</Text>
                  </TouchableOpacity>
                )}

                {(selectedQuotation.status === 'pending' || selectedQuotation.status === 'approved') && (
                  <View style={styles.enquirySection}>
                    <Text style={styles.enquiryLabel}>Have questions or want changes?</Text>
                    <TextInput
                      style={styles.enquiryInput}
                      placeholder="Enter your message..."
                      value={enquiryMessage}
                      onChangeText={setEnquiryMessage}
                      multiline
                      numberOfLines={3}
                    />
                    <TouchableOpacity style={styles.enquiryButton} onPress={handleRequestReview}>
                      <Ionicons name="chatbubble" size={18} color="#7B2D8E" />
                      <Text style={styles.enquiryButtonText}>Request Review</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Approval Modal */}
      <Modal visible={showApprovalModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Confirm Project Details</Text>
              <TouchableOpacity onPress={() => setShowApprovalModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.approvalInfo}>
                Please provide your property details to start the project.
              </Text>

              <Text style={styles.inputLabel}>Unit Number *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., T3-841"
                value={unitNumber}
                onChangeText={setUnitNumber}
              />

              <Text style={styles.inputLabel}>Block (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., A, B, Tower 1"
                value={block}
                onChangeText={setBlock}
              />

              <Text style={styles.inputLabel}>Full Address *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter complete address"
                value={address}
                onChangeText={setAddress}
                multiline
                numberOfLines={3}
              />

              <Text style={styles.inputLabel}>Notes (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Any special instructions"
                value={approvalNotes}
                onChangeText={setApprovalNotes}
                multiline
                numberOfLines={2}
              />

              <TouchableOpacity style={styles.confirmButton} onPress={handleApproveQuotation}>
                <Text style={styles.confirmButtonText}>Confirm & Start Project</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Project Detail Modal */}
      <Modal visible={showProjectModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Project Progress</Text>
              <TouchableOpacity onPress={() => setShowProjectModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {selectedProject && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.projectInfo}>
                  <Text style={styles.projectUnit}>Unit {selectedProject.unit_number}</Text>
                  {selectedProject.block && <Text style={styles.projectBlock}>Block {selectedProject.block}</Text>}
                  <Text style={styles.projectAddress}>{selectedProject.address}</Text>
                </View>

                <View style={styles.progressSection}>
                  <Text style={styles.progressLabel}>Progress: {selectedProject.completion_percentage}%</Text>
                  <View style={styles.progressBarLarge}>
                    <View style={[styles.progressFillLarge, { width: `${selectedProject.completion_percentage}%` }]} />
                  </View>
                </View>

                <Text style={styles.photosTitle}>Progress Photos ({selectedProject.progress_photos.length})</Text>
                {selectedProject.progress_photos.length === 0 ? (
                  <Text style={styles.noPhotosText}>No photos uploaded yet</Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosScroll}>
                    {selectedProject.progress_photos.map((photo, index) => (
                      <View key={index} style={styles.photoCard}>
                        <Image source={{ uri: `${API_URL}${photo.url}` }} style={styles.photoImage} />
                        <Text style={styles.photoDescription}>{photo.description}</Text>
                      </View>
                    ))}
                  </ScrollView>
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
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  greeting: { fontSize: 12, color: '#666' },
  userName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  closeButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center' },
  tabBar: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#7B2D8E' },
  tabLabel: { fontSize: 14, color: '#999' },
  tabLabelActive: { color: '#7B2D8E', fontWeight: '600' },
  content: { padding: 16 },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyStateText: { fontSize: 16, color: '#666', marginTop: 16 },
  emptyStateSubtext: { fontSize: 14, color: '#999', marginTop: 4 },
  emptyStateButton: { marginTop: 20, backgroundColor: '#7B2D8E', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  emptyStateButtonText: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  cardSubtitle: { fontSize: 13, color: '#666', marginBottom: 8 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  cardAmount: { fontSize: 18, fontWeight: 'bold', color: '#7B2D8E' },
  cardDate: { fontSize: 12, color: '#999' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  projectCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#7B2D8E' },
  addressText: { fontSize: 12, color: '#999', marginVertical: 8 },
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressBar: { flex: 1, height: 8, backgroundColor: '#e0e0e0', borderRadius: 4 },
  progressFill: { height: '100%', backgroundColor: '#7B2D8E', borderRadius: 4 },
  progressText: { fontSize: 12, fontWeight: '600', color: '#7B2D8E', width: 40 },
  photosPreview: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  photosCount: { fontSize: 12, color: '#666' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalBody: { padding: 16 },
  viewOnlyNotice: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#F3E5F5', 
    padding: 10, 
    borderRadius: 8, 
    marginBottom: 16, 
    gap: 8 
  },
  viewOnlyText: { 
    fontSize: 13, 
    color: '#7B2D8E', 
    fontWeight: '500' 
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  detailLabel: { fontSize: 14, color: '#666' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#333' },
  notesSection: { backgroundColor: '#FFF3E0', padding: 12, borderRadius: 8, marginTop: 16 },
  notesLabel: { fontSize: 12, color: '#F57C00', fontWeight: '600', marginBottom: 4 },
  notesText: { fontSize: 14, color: '#666' },
  disclaimerSection: { 
    backgroundColor: '#FFF8E1', 
    borderRadius: 12, 
    marginTop: 20, 
    borderWidth: 1, 
    borderColor: '#FFE082',
    overflow: 'hidden',
  },
  disclaimerHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    padding: 14, 
    backgroundColor: '#F3E5F5',
    borderBottomWidth: 1,
    borderBottomColor: '#E1BEE7',
  },
  disclaimerTitle: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: '#7B2D8E',
  },
  disclaimerContent: { 
    padding: 14,
    gap: 12,
  },
  disclaimerItem: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    gap: 10,
  },
  disclaimerText: { 
    fontSize: 13, 
    color: '#5D4037', 
    flex: 1,
    lineHeight: 18,
  },
  disclaimerFooter: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    padding: 12, 
    backgroundColor: '#E8F5E9',
    borderTopWidth: 1,
    borderTopColor: '#C8E6C9',
  },
  disclaimerFooterText: { 
    fontSize: 12, 
    color: '#2E7D32',
    fontWeight: '500',
  },
  approveButton: { backgroundColor: '#4CAF50', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, marginTop: 20, gap: 8 },
  approveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  enquirySection: { marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#eee' },
  enquiryLabel: { fontSize: 14, color: '#666', marginBottom: 12 },
  enquiryInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 12, height: 80, textAlignVertical: 'top', marginBottom: 12 },
  enquiryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3E5F5', padding: 12, borderRadius: 8, gap: 8 },
  enquiryButtonText: { color: '#7B2D8E', fontSize: 14, fontWeight: '600' },
  approvalInfo: { fontSize: 14, color: '#666', marginBottom: 20, lineHeight: 20 },
  inputLabel: { fontSize: 12, color: '#666', marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 12, fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  confirmButton: { backgroundColor: '#7B2D8E', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24, marginBottom: 32 },
  confirmButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  projectInfo: { marginBottom: 20 },
  projectUnit: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  projectBlock: { fontSize: 16, color: '#666' },
  projectAddress: { fontSize: 14, color: '#999', marginTop: 8 },
  progressSection: { marginBottom: 24 },
  progressLabel: { fontSize: 14, color: '#666', marginBottom: 8 },
  progressBarLarge: { height: 12, backgroundColor: '#e0e0e0', borderRadius: 6 },
  progressFillLarge: { height: '100%', backgroundColor: '#7B2D8E', borderRadius: 6 },
  photosTitle: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 12 },
  noPhotosText: { fontSize: 14, color: '#999', textAlign: 'center', padding: 20 },
  photosScroll: { marginBottom: 32 },
  photoCard: { marginRight: 12, width: 150 },
  photoImage: { width: 150, height: 150, borderRadius: 8, backgroundColor: '#f0f0f0' },
  photoDescription: { fontSize: 12, color: '#666', marginTop: 4 },
});
