import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Linking,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import axios from 'axios';
import { API_URL } from '../lib/api';

const DESIGN_SCOPES = [
  { value: 'full_home', label: 'Full Home', icon: 'home' },
  { value: 'kitchen', label: 'Kitchen', icon: 'restaurant' },
  { value: 'bathroom', label: 'Bathroom', icon: 'water' },
  { value: 'office', label: 'Office', icon: 'business' },
];

const PROJECT_TYPES = [
  { value: 'residential', label: 'Residential', icon: 'home', rate_per_sqft: 1800, premium_rate: 2500, luxury_rate: 4000 },
  { value: 'commercial', label: 'Commercial', icon: 'business', rate_per_sqft: 2200, premium_rate: 3200, luxury_rate: 5000 },
  { value: 'office', label: 'Office Spaces', icon: 'briefcase', rate_per_sqft: 2000, premium_rate: 2900, luxury_rate: 4500 },
];

interface DesignType {
  design_type_id: string;
  label: string;
  value: string;
  multiplier: number;
  icon: string;
}

interface AddOn {
  addon_id: string;
  label: string;
  value: string;
  cost: number;
  icon: string;
  description: string;
}

export default function QuotationCalculatorScreen() {
  const router = useRouter();
  
  // Step tracking
  const [currentStep, setCurrentStep] = useState(1);
  
  // Step 1: Design Type selection
  const [mode, setMode] = useState<'full' | 'services' | ''>('');
  
  // Step 2: Project Type
  const [projectType, setProjectType] = useState('');
  
  // Step 3: Area & Configuration
  const [squareFeet, setSquareFeet] = useState('');
  const [designScope, setDesignScope] = useState('');
  
  // Step 4: Interior Quality
  const [designType, setDesignType] = useState('');
  
  // Common states
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [quotation, setQuotation] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Submit modal states
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // Dynamic data from API
  const [designTypes, setDesignTypes] = useState<DesignType[]>([]);
  const [services, setServices] = useState<AddOn[]>([]);

  useEffect(() => {
    fetchPricingData();
  }, []);

  const fetchPricingData = async () => {
    try {
      const [designRes, servicesRes] = await Promise.all([
        axios.get(`${API_URL}/api/pricing/design-types`),
        axios.get(`${API_URL}/api/pricing/addons`),
      ]);
      
      setDesignTypes(designRes.data);
      setServices(servicesRes.data);
    } catch (error) {
      console.error('Error fetching pricing:', error);
      Alert.alert('Error', 'Failed to load pricing data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        if (!mode) {
          Alert.alert('Error', 'Please select a design type');
          return false;
        }
        return true;
      case 2:
        if (!projectType) {
          Alert.alert('Error', 'Please select a project type');
          return false;
        }
        return true;
      case 3:
        if (mode === 'full') {
          if (!squareFeet || !designScope) {
            Alert.alert('Error', 'Please fill all required fields');
            return false;
          }
          const sqft = parseFloat(squareFeet);
          if (isNaN(sqft) || sqft <= 0) {
            Alert.alert('Error', 'Please enter valid square feet');
            return false;
          }
        } else {
          if (selectedServices.length === 0) {
            Alert.alert('Error', 'Please select at least one service');
            return false;
          }
        }
        return true;
      case 4:
        if (mode === 'full' && !designType) {
          Alert.alert('Error', 'Please select an interior quality');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const goToNextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 5) {
        setCurrentStep(currentStep + 1);
      } else {
        calculateQuotation();
      }
    }
  };

  const goToPreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const calculateQuotation = () => {
    if (mode === 'full') {
      const sqft = parseFloat(squareFeet);
      const propertyObj = PROJECT_TYPES.find((p) => p.value === projectType);

      if (!propertyObj) return;

      let ratePerSqft = propertyObj.rate_per_sqft;
      if (designType === 'premium' && propertyObj.premium_rate) {
        ratePerSqft = propertyObj.premium_rate;
      } else if (designType === 'luxury' && propertyObj.luxury_rate) {
        ratePerSqft = propertyObj.luxury_rate;
      }

      let baseCost = sqft * ratePerSqft;

      let servicesCost = 0;
      selectedServices.forEach((serviceId) => {
        const service = services.find((s) => s.value === serviceId);
        if (service) {
          servicesCost += service.cost;
        }
      });

      setQuotation(baseCost + servicesCost);
      setCurrentStep(5);
    } else {
      let totalCost = 0;
      selectedServices.forEach((serviceId) => {
        const service = services.find((s) => s.value === serviceId);
        if (service) {
          totalCost += service.cost;
        }
      });

      setQuotation(totalCost);
      setCurrentStep(5);
    }
  };

  const toggleService = (value: string) => {
    if (selectedServices.includes(value)) {
      setSelectedServices(selectedServices.filter((s) => s !== value));
    } else {
      setSelectedServices([...selectedServices, value]);
    }
  };

  const handleWhatsAppShare = async () => {
    let message = `Hi! I used your quotation calculator.\\n\\n`;

    if (mode === 'full') {
      const property = PROJECT_TYPES.find((p) => p.value === projectType);
      const design = designTypes.find((d) => d.value === designType);
      const scope = DESIGN_SCOPES.find((s) => s.value === designScope);
      
      message += `*Full Design Quote:*\\n`;
      message += `- Project Type: ${property?.label || projectType}\\n`;
      message += `- Area: ${squareFeet} sq ft\\n`;
      message += `- Design Scope: ${scope?.label}\\n`;
      message += `- Interior Quality: ${design?.label}\\n`;
    } else {
      message += `*Individual Services Quote:*\\n`;
    }

    if (selectedServices.length > 0) {
      message += `\\n*Selected Services:*\\n`;
      selectedServices.forEach((serviceId) => {
        const service = services.find((s) => s.value === serviceId);
        if (service) {
          message += `- ${service.label}: ₹${service.cost.toLocaleString('en-IN')}\\n`;
        }
      });
    }

    message += `\\n*Total Estimated Cost: ₹${quotation.toLocaleString('en-IN')}*\\n\\n`;
    message += `I'd like to discuss this project further.`;

    const whatsappUrl = `https://wa.me/918448333561?text=${encodeURIComponent(message)}`;
    
    if (Platform.OS === 'web') {
      window.open(whatsappUrl, '_blank');
    } else {
      const canOpen = await Linking.canOpenURL(whatsappUrl);
      if (canOpen) {
        await Linking.openURL(whatsappUrl);
      } else {
        Alert.alert('WhatsApp not available', 'Please install WhatsApp to share this quote.');
      }
    }
  };

  const handleCallNow = () => {
    Linking.openURL('tel:+918448333561');
  };

  const handleSubmitQuotation = async () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      Alert.alert('Error', 'Please enter your name and phone number');
      return;
    }

    if (customerPhone.length < 10) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }

    setSubmitting(true);
    try {
      const selectedServicesList = selectedServices.map((serviceId) => {
        const service = services.find((s) => s.value === serviceId);
        return {
          label: service?.label || '',
          value: serviceId,
          cost: service?.cost || 0,
        };
      });

      const property = PROJECT_TYPES.find((p) => p.value === projectType);
      const design = designTypes.find((d) => d.value === designType);
      const scope = DESIGN_SCOPES.find((s) => s.value === designScope);

      await axios.post(`${API_URL}/api/quotations`, {
        name: customerName,
        phone: customerPhone,
        mode: mode,
        design_scope: scope?.label || null,
        project_type: property?.label || null,
        interior_quality: design?.label || null,
        square_feet: mode === 'full' ? parseInt(squareFeet) : null,
        services: selectedServicesList,
        total: quotation,
      });

      setShowSubmitModal(false);
      setSubmitting(false);
      
      router.replace(`/quote-success?amount=${quotation}`);
    } catch (error) {
      console.error('Error submitting quotation:', error);
      setSubmitting(false);
      Alert.alert('Error', 'Failed to submit quotation. Please try again.');
    }
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const getIconName = (iconName: string): any => {
    const iconMap: { [key: string]: any } = {
      home: 'home',
      business: 'business',
      briefcase: 'briefcase',
      restaurant: 'restaurant',
      'star-outline': 'star-outline',
      'star-half': 'star-half',
      star: 'star',
      bed: 'bed',
      water: 'water',
      layers: 'layers',
      bulb: 'bulb',
      cube: 'cube',
    };
    return iconMap[iconName] || 'star';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading pricing data...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Get Your Quote</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Step Indicator */}
      <View style={styles.stepIndicator}>
        {[1, 2, 3, 4, 5].map((step) => (
          <View key={step} style={styles.stepIndicatorItem}>
            <View style={[
              styles.stepDot,
              currentStep >= step && styles.stepDotActive,
            ]}>
              {currentStep > step ? (
                <Ionicons name="checkmark" size={14} color="#fff" />
              ) : (
                <Text style={styles.stepNumber}>{step}</Text>
              )}
            </View>
            {step < 5 && (
              <View style={[
                styles.stepLine,
                currentStep > step && styles.stepLineActive,
              ]} />
            )}
          </View>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Step 1: Design Type */}
        {currentStep === 1 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Step 1: Select Design Type</Text>
            <Text style={styles.stepSubtitle}>What type of project are you planning?</Text>

            <TouchableOpacity
              style={[styles.designTypeCard, mode === 'full' && styles.designTypeCardSelected]}
              onPress={() => setMode('full')}
            >
              <Ionicons name="home" size={40} color={mode === 'full' ? '#7B2D8E' : '#999'} />
              <Text style={[styles.designTypeTitle, mode === 'full' && styles.designTypeTextSelected]}>
                Full Design
              </Text>
              <Text style={styles.designTypeDescription}>
                Complete home or space design
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.designTypeCard, mode === 'services' && styles.designTypeCardSelected]}
              onPress={() => setMode('services')}
            >
              <Ionicons name="list" size={40} color={mode === 'services' ? '#7B2D8E' : '#999'} />
              <Text style={[styles.designTypeTitle, mode === 'services' && styles.designTypeTextSelected]}>
                Individual Services
              </Text>
              <Text style={styles.designTypeDescription}>
                Specific services only
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Step 2: Project Type */}
        {currentStep === 2 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Step 2: Select Project Type</Text>
            <Text style={styles.stepSubtitle}>What type of project is this?</Text>

            <View style={styles.projectTypeGrid}>
              {PROJECT_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={[
                    styles.projectTypeCard,
                    projectType === type.value && styles.projectTypeCardSelected,
                  ]}
                  onPress={() => setProjectType(type.value)}
                >
                  <Ionicons
                    name={getIconName(type.icon)}
                    size={32}
                    color={projectType === type.value ? '#fff' : '#666'}
                  />
                  <Text style={[
                    styles.projectTypeLabel,
                    projectType === type.value && styles.projectTypeTextSelected,
                  ]}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Step 3: Area & Configuration */}
        {currentStep === 3 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Step 3: Area & Configuration</Text>
            <Text style={styles.stepSubtitle}>Tell us about your space</Text>

            {mode === 'full' && (
              <>
                <View style={styles.section}>
                  <Text style={styles.label}>Area (Square Feet) <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={squareFeet}
                    onChangeText={setSquareFeet}
                    placeholder="Enter area in sq ft"
                    placeholderTextColor="#999"
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.section}>
                  <Text style={styles.label}>Design Scope <Text style={styles.required}>*</Text></Text>
                  <View style={styles.chipsContainer}>
                    {DESIGN_SCOPES.map((scope) => (
                      <TouchableOpacity
                        key={scope.value}
                        style={[
                          styles.chip,
                          designScope === scope.value && styles.chipSelected,
                        ]}
                        onPress={() => setDesignScope(scope.value)}
                      >
                        <Ionicons
                          name={getIconName(scope.icon)}
                          size={16}
                          color={designScope === scope.value ? '#fff' : '#666'}
                        />
                        <Text style={[
                          styles.chipText,
                          designScope === scope.value && styles.chipTextSelected,
                        ]}>
                          {scope.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}

            {mode === 'services' && (
              <View style={styles.section}>
                <Text style={styles.label}>Select Services <Text style={styles.required}>*</Text></Text>
                <Text style={styles.helperText}>Choose the specific services you need</Text>
                <View style={styles.servicesContainer}>
                  {services.map((service) => (
                    <TouchableOpacity
                      key={service.value}
                      style={[
                        styles.serviceCard,
                        selectedServices.includes(service.value) && styles.serviceCardSelected,
                      ]}
                      onPress={() => toggleService(service.value)}
                    >
                      <View style={styles.serviceHeader}>
                        <View style={styles.serviceLeft}>
                          <Ionicons
                            name={selectedServices.includes(service.value) ? 'checkbox' : 'square-outline'}
                            size={24}
                            color={selectedServices.includes(service.value) ? '#4A90E2' : '#999'}
                          />
                          <View style={styles.serviceInfo}>
                            <Text style={styles.serviceLabel}>{service.label}</Text>
                            <Text style={styles.serviceDescription}>{service.description}</Text>
                          </View>
                        </View>
                        <Text style={styles.serviceCost}>{formatCurrency(service.cost)}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {/* Step 4: Interior Quality */}
        {currentStep === 4 && mode === 'full' && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Step 4: Interior Quality</Text>
            <Text style={styles.stepSubtitle}>Choose the design level</Text>

            <View style={styles.qualityGrid}>
              {designTypes.map((type) => {
                const property = PROJECT_TYPES.find((p) => p.value === projectType);
                
                const rate = type.value === 'premium' && property?.premium_rate
                  ? property.premium_rate
                  : type.value === 'luxury' && property?.luxury_rate
                  ? property.luxury_rate
                  : property?.rate_per_sqft || 0;

                return (
                  <TouchableOpacity
                    key={type.value}
                    style={[
                      styles.qualityCard,
                      designType === type.value && styles.qualityCardSelected,
                    ]}
                    onPress={() => setDesignType(type.value)}
                  >
                    <Ionicons
                      name={getIconName(type.icon)}
                      size={32}
                      color={designType === type.value ? '#fff' : '#666'}
                    />
                    <Text style={[
                      styles.qualityTitle,
                      designType === type.value && styles.qualityTitleSelected,
                    ]}>
                      {type.label}
                    </Text>
                    <Text style={styles.qualityRate}>
                      {formatCurrency(rate)}/sq ft
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Step 5: Estimated Cost */}
        {currentStep === 5 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Your Estimated Quote</Text>
            
            <View style={styles.resultCard}>
              <Text style={styles.resultAmount}>{formatCurrency(quotation)}</Text>
              <Text style={styles.resultNote}>
                * This is an approximate estimate. Final cost may vary based on actual requirements, materials, and site conditions.
              </Text>
            </View>

            <View style={styles.quoteDetailsCard}>
              <Text style={styles.detailsTitle}>Quote Details</Text>
              {mode === 'full' && (
                <>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Project Type:</Text>
                    <Text style={styles.detailValue}>
                      {PROJECT_TYPES.find((p) => p.value === projectType)?.label}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Area:</Text>
                    <Text style={styles.detailValue}>{squareFeet} sq ft</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Design Scope:</Text>
                    <Text style={styles.detailValue}>
                      {DESIGN_SCOPES.find((s) => s.value === designScope)?.label}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Interior Quality:</Text>
                    <Text style={styles.detailValue}>
                      {designTypes.find((d) => d.value === designType)?.label}
                    </Text>
                  </View>
                </>
              )}
              {selectedServices.length > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Services:</Text>
                  <Text style={styles.detailValue}>{selectedServices.length} selected</Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={styles.submitQuoteButton}
              onPress={() => setShowSubmitModal(true)}
            >
              <Ionicons name="send" size={20} color="#fff" />
              <Text style={styles.submitQuoteButtonText}>Submit Quote & Get Callback</Text>
            </TouchableOpacity>

            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={styles.whatsappButton}
                onPress={handleWhatsAppShare}
              >
                <Ionicons name="logo-whatsapp" size={20} color="#fff" />
                <Text style={styles.whatsappButtonText}>Share on WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.callButton} onPress={handleCallNow}>
                <Ionicons name="call" size={20} color="#4A90E2" />
                <Text style={styles.callButtonText}>Call Now</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.bookButton}
              onPress={() => router.push('/book-consultation')}
            >
              <Ionicons name="calendar" size={20} color="#fff" />
              <Text style={styles.bookButtonText}>Book Free Consultation</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Navigation Buttons */}
        {currentStep < 5 && (
          <View style={styles.navigationContainer}>
            {currentStep > 1 && (
              <TouchableOpacity
                style={styles.backButton}
                onPress={goToPreviousStep}
              >
                <Ionicons name="arrow-back" size={20} color="#4A90E2" />
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.nextButton, currentStep === 1 && !mode && styles.nextButtonDisabled]}
              onPress={goToNextStep}
              disabled={currentStep === 1 && !mode}
            >
              <Text style={styles.nextButtonText}>
                {currentStep === 4 ? 'Calculate Quote' : 'Next'}
              </Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        )}

        {currentStep === 5 && (
          <TouchableOpacity
            style={styles.restartButton}
            onPress={() => {
              setCurrentStep(1);
              setMode('');
              setProjectType('');
              setSquareFeet('');
              setDesignScope('');
              setDesignType('');
              setSelectedServices([]);
              setQuotation(0);
            }}
          >
            <Ionicons name="refresh" size={20} color="#fff" />
            <Text style={styles.restartButtonText}>Start New Quote</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Submit Quote Modal */}
      <Modal
        visible={showSubmitModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSubmitModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Submit Your Quote</Text>
              <TouchableOpacity onPress={() => setShowSubmitModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Enter your details and our team will contact you shortly
            </Text>

            <View style={styles.modalQuotePreview}>
              <Text style={styles.modalQuoteLabel}>Estimated Quote</Text>
              <Text style={styles.modalQuoteAmount}>{formatCurrency(quotation)}</Text>
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Your Name *</Text>
              <TextInput
                style={styles.modalInput}
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Enter your name"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Phone Number *</Text>
              <TextInput
                style={styles.modalInput}
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="Enter your phone number"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>

            <TouchableOpacity
              style={[styles.modalSubmitButton, submitting && styles.modalSubmitButtonDisabled]}
              onPress={handleSubmitQuotation}
              disabled={submitting}
            >
              {submitting ? (
                <Text style={styles.modalSubmitButtonText}>Submitting...</Text>
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.modalSubmitButtonText}>Submit & Get Callback</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.modalDisclaimer}>
              By submitting, you agree to receive a callback from our team
            </Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: '#fff',
  },
  stepIndicatorItem: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  stepDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotActive: {
    backgroundColor: '#4A90E2',
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#999',
  },
  stepLine: {
    width: 30,
    height: 2,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 4,
  },
  stepLineActive: {
    backgroundColor: '#4A90E2',
  },
  content: {
    padding: 16,
  },
  stepContent: {
    marginBottom: 20,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
  },
  designTypeCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
    marginBottom: 12,
  },
  designTypeCardSelected: {
    borderColor: '#4A90E2',
    backgroundColor: '#E3F2FD',
  },
  designTypeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
  },
  designTypeTextSelected: {
    color: '#4A90E2',
  },
  designTypeDescription: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  projectTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  projectTypeCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  projectTypeCardSelected: {
    borderColor: '#4A90E2',
    backgroundColor: '#E3F2FD',
  },
  projectTypeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
  },
  projectTypeTextSelected: {
    color: '#4A90E2',
  },
  qualityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  qualityCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  qualityCardSelected: {
    borderColor: '#4A90E2',
    backgroundColor: '#E3F2FD',
  },
  qualityTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
  },
  qualityTitleSelected: {
    color: '#4A90E2',
  },
  qualityRate: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  required: {
    color: '#F44336',
  },
  helperText: {
    fontSize: 13,
    color: '#666',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  chipSelected: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },
  chipText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#fff',
  },
  servicesContainer: {
    gap: 12,
  },
  serviceCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
  },
  serviceCardSelected: {
    borderColor: '#4A90E2',
    backgroundColor: '#F0F8FF',
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  serviceLeft: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceLabel: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 13,
    color: '#666',
  },
  serviceCost: {
    fontSize: 16,
    color: '#4A90E2',
    fontWeight: 'bold',
  },
  navigationContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 20,
  },
  backButton: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: '#4A90E2',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backButtonText: {
    color: '#4A90E2',
    fontSize: 16,
    fontWeight: '600',
  },
  nextButton: {
    flex: 2,
    flexDirection: 'row',
    backgroundColor: '#4A90E2',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  restartButton: {
    flexDirection: 'row',
    backgroundColor: '#666',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  restartButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginBottom: 16,
  },
  resultAmount: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#4CAF50',
    textAlign: 'center',
    marginBottom: 12,
  },
  resultNote: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  quoteDetailsCard: {
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  detailsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: '#333',
    fontWeight: '600',
  },
  submitQuoteButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  submitQuoteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  whatsappButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#25D366',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  whatsappButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  callButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: '#4A90E2',
  },
  callButtonText: {
    color: '#4A90E2',
    fontSize: 14,
    fontWeight: '600',
  },
  bookButton: {
    flexDirection: 'row',
    backgroundColor: '#FF9800',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  modalQuotePreview: {
    backgroundColor: '#E8F5E9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  modalQuoteLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  modalQuoteAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  modalInputGroup: {
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  modalSubmitButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  modalSubmitButtonDisabled: {
    opacity: 0.6,
  },
  modalSubmitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalDisclaimer: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 12,
  },
});
