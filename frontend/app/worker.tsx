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
  Image,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { API_URL } from '../lib/api';

interface Project {
  project_id: string;
  customer_name: string;
  unit_number: string;
  block?: string;
  address: string;
  property_type?: string;
  status: string;
  completion_percentage: number;
  progress_photos: { url: string; description: string }[];
  total_amount: number;
  created_at: string;
}

export default function WorkerDashboard() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [uploadDescription, setUploadDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/projects/my-assigned`, { headers });
      setProjects(response.data.projects || []);
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // Delay navigation to avoid "navigate before mounting" error
    const checkAuth = () => {
      if (user?.role !== 'worker' && user?.role !== 'admin') {
        setTimeout(() => router.replace('/(tabs)/home'), 0);
        return;
      }
      fetchProjects();
    };
    checkAuth();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProjects();
  };

  const handleUpdateProgress = async (projectId: string, status: string, percentage: number) => {
    try {
      await axios.post(
        `${API_URL}/api/projects/${projectId}/progress`,
        { status, completion_percentage: percentage, notes: `Status updated to ${status}` },
        { headers }
      );
      Alert.alert('Success', 'Progress updated');
      fetchProjects();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to update');
    }
  };

  const handleUploadPhoto = async (projectId: string) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (result.canceled) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      const uri = result.assets[0].uri;
      const filename = uri.split('/').pop() || 'photo.jpg';
      
      formData.append('file', {
        uri,
        name: filename,
        type: 'image/jpeg',
      } as any);
      formData.append('description', uploadDescription || 'Progress photo');

      await axios.post(
        `${API_URL}/api/projects/${projectId}/upload-photo`,
        formData,
        {
          headers: {
            ...headers,
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      Alert.alert('Success', 'Photo uploaded successfully');
      setUploadDescription('');
      fetchProjects();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to upload photo');
    } finally {
      setIsUploading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#4CAF50';
      case 'in_progress': return '#FF9800';
      case 'on_hold': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

  if (user?.role !== 'worker' && user?.role !== 'admin') return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Worker Dashboard</Text>
          <Text style={styles.userName}>{user?.name}</Text>
        </View>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: '#FFF3E0' }]}>
          <Text style={styles.statValue}>{projects.length}</Text>
          <Text style={styles.statLabel}>Assigned</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#E8F5E9' }]}>
          <Text style={styles.statValue}>
            {projects.filter(p => p.status === 'in_progress').length}
          </Text>
          <Text style={styles.statLabel}>In Progress</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}>
          <Text style={styles.statValue}>
            {projects.filter(p => p.status === 'completed').length}
          </Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* Projects List */}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#FF9800']} />}
      >
        <Text style={styles.sectionTitle}>My Assigned Projects</Text>
        
        {isLoading ? (
          <ActivityIndicator size="large" color="#FF9800" style={{ marginTop: 40 }} />
        ) : projects.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="construct-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No projects assigned yet</Text>
            <Text style={styles.emptyStateSubtext}>Wait for admin to assign projects to you</Text>
          </View>
        ) : (
          projects.map((project) => (
            <TouchableOpacity
              key={project.project_id}
              style={styles.projectCard}
              onPress={() => {
                setSelectedProject(project);
                setShowProjectModal(true);
              }}
            >
              <View style={styles.projectHeader}>
                <View>
                  <Text style={styles.projectUnit}>Unit {project.unit_number}</Text>
                  {project.block && <Text style={styles.projectBlock}>Block {project.block}</Text>}
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(project.status) }]}>
                  <Text style={styles.statusText}>{project.status.replace('_', ' ')}</Text>
                </View>
              </View>
              
              <Text style={styles.customerName}>{project.customer_name}</Text>
              <Text style={styles.address} numberOfLines={2}>{project.address}</Text>
              
              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${project.completion_percentage}%` }]} />
                </View>
                <Text style={styles.progressText}>{project.completion_percentage}%</Text>
              </View>

              {/* Quick Actions */}
              <View style={styles.quickActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleUploadPhoto(project.project_id)}
                >
                  <Ionicons name="camera" size={18} color="#1976D2" />
                  <Text style={styles.actionButtonText}>Upload Photo</Text>
                </TouchableOpacity>
                
                {project.status !== 'completed' && (
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#E8F5E9' }]}
                    onPress={() => handleUpdateProgress(
                      project.project_id,
                      project.status === 'pending' ? 'in_progress' : 'completed',
                      project.status === 'pending' ? 10 : 100
                    )}
                  >
                    <Ionicons name="checkmark-circle" size={18} color="#388E3C" />
                    <Text style={[styles.actionButtonText, { color: '#388E3C' }]}>
                      {project.status === 'pending' ? 'Start Work' : 'Complete'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Project Detail Modal */}
      <Modal visible={showProjectModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Project Details</Text>
              <TouchableOpacity onPress={() => setShowProjectModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {selectedProject && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Unit</Text>
                  <Text style={styles.detailValue}>
                    {selectedProject.unit_number}{selectedProject.block ? `, Block ${selectedProject.block}` : ''}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Customer</Text>
                  <Text style={styles.detailValue}>{selectedProject.customer_name}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Address</Text>
                  <Text style={styles.detailValue}>{selectedProject.address}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedProject.status) }]}>
                    <Text style={styles.statusText}>{selectedProject.status.replace('_', ' ')}</Text>
                  </View>
                </View>

                {/* Progress Photos */}
                <Text style={[styles.detailLabel, { marginTop: 16, marginBottom: 8 }]}>
                  Progress Photos ({selectedProject.progress_photos.length})
                </Text>
                
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {selectedProject.progress_photos.map((photo, index) => (
                    <View key={index} style={styles.photoThumb}>
                      <Image 
                        source={{ uri: `${API_URL}${photo.url}` }} 
                        style={styles.photoImage}
                      />
                      <Text style={styles.photoDesc} numberOfLines={1}>
                        {photo.description}
                      </Text>
                    </View>
                  ))}
                  {selectedProject.progress_photos.length === 0 && (
                    <Text style={styles.noPhotosText}>No photos uploaded yet</Text>
                  )}
                </ScrollView>

                {/* Upload Section */}
                <View style={styles.uploadSection}>
                  <TextInput
                    style={styles.uploadInput}
                    placeholder="Photo description (optional)"
                    value={uploadDescription}
                    onChangeText={setUploadDescription}
                  />
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={() => handleUploadPhoto(selectedProject.project_id)}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="camera" size={20} color="#fff" />
                        <Text style={styles.uploadButtonText}>Upload New Photo</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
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
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: { flexDirection: 'row', padding: 16, gap: 12 },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: 11, color: '#666', marginTop: 4 },
  content: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 16 },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyStateText: { fontSize: 16, color: '#666', marginTop: 16 },
  emptyStateSubtext: { fontSize: 14, color: '#999', marginTop: 4 },
  projectCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  projectHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  projectUnit: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  projectBlock: { fontSize: 14, color: '#666' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  customerName: { fontSize: 14, color: '#666', marginBottom: 4 },
  address: { fontSize: 12, color: '#999', marginBottom: 12 },
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  progressBar: { flex: 1, height: 8, backgroundColor: '#e0e0e0', borderRadius: 4 },
  progressFill: { height: '100%', backgroundColor: '#FF9800', borderRadius: 4 },
  progressText: { fontSize: 12, fontWeight: '600', color: '#FF9800', width: 40 },
  quickActions: { flexDirection: 'row', gap: 8 },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E3F2FD',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: { fontSize: 12, fontWeight: '600', color: '#1976D2' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85%' },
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
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  detailLabel: { fontSize: 14, color: '#666' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#333', flex: 1, textAlign: 'right' },
  photoThumb: { marginRight: 12, width: 100 },
  photoImage: { width: 100, height: 100, borderRadius: 8, backgroundColor: '#f0f0f0' },
  photoDesc: { fontSize: 10, color: '#666', marginTop: 4 },
  noPhotosText: { fontSize: 14, color: '#999', padding: 20 },
  uploadSection: { marginTop: 20, marginBottom: 32 },
  uploadInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 12, marginBottom: 12 },
  uploadButton: {
    backgroundColor: '#FF9800',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  uploadButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
