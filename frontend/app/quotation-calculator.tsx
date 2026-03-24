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
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { SERVICE_IMAGES } from '../assets/images/service-images';
import { useRouter } from 'expo-router';
import axios from 'axios';
import { API_URL } from '../lib/api';

// Design Scope Options
const DESIGN_SCOPES = [
  { value: 'residential', label: 'Residential', icon: 'home', rate_per_sqft: 1800, premium_rate: 2500, luxury_rate: 4000 },
  { value: 'commercial', label: 'Commercial', icon: 'business', rate_per_sqft: 2200, premium_rate: 3200, luxury_rate: 5000 },
  { value: 'office', label: 'Office Spaces', icon: 'briefcase', rate_per_sqft: 2000, premium_rate: 2900, luxury_rate: 4500 },
];

// Design Type Options (Quality Levels)
const DESIGN_TYPE_OPTIONS = [
  { value: 'standard', label: 'Standard', icon: 'star-outline', multiplier: 1 },
  { value: 'premium', label: 'Premium', icon: 'star-half', multiplier: 1.5 },
  { value: 'luxury', label: 'Luxury', icon: 'star', multiplier: 2 },
];

// Predefined Services List
const SERVICES_LIST = [
  // Residential Services
  { addon_id: 'kitchen', label: 'Kitchen', value: 'kitchen', cost: 50000, normalRate: 500, luxuryRate: 900, icon: 'restaurant', description: 'Full kitchen design and renovation', category: 'residential' },
  { addon_id: 'wardrobe', label: 'Wardrobe', value: 'wardrobe', cost: 30000, normalRate: 400, luxuryRate: 750, icon: 'layers', description: 'Custom wardrobe and storage solutions', category: 'residential' },
  { addon_id: 'living_room', label: 'Living Room', value: 'living_room', cost: 40000, normalRate: 450, luxuryRate: 850, icon: 'home', description: 'Living room design and layout', category: 'residential' },
  { addon_id: 'bedroom', label: 'Bedroom Renovation', value: 'bedroom', cost: 35000, normalRate: 400, luxuryRate: 800, icon: 'bed', description: 'Complete bedroom renovation', category: 'residential' },
  { addon_id: 'tv_unit', label: 'TV Unit', value: 'tv_unit', cost: 25000, normalRate: 350, luxuryRate: 650, icon: 'home', description: 'Modern TV unit design', category: 'residential' },
  { addon_id: 'wall_mod', label: 'Wall Modernisation', value: 'wall_mod', cost: 20000, normalRate: 300, luxuryRate: 600, icon: 'square-outline', description: 'Wall design and modernisation', category: 'residential' },
  { addon_id: 'balcony', label: 'Balcony Renovation', value: 'balcony', cost: 28000, normalRate: 350, luxuryRate: 700, icon: 'water', description: 'Balcony design and renovation', category: 'residential' },
  
  // Commercial Services
  { addon_id: 'office_interior', label: 'Office Interior Design', value: 'office_interior', cost: 80000, normalRate: 600, luxuryRate: 1100, icon: 'business', description: 'Complete office space design', category: 'commercial' },
  { addon_id: 'reception_area', label: 'Reception Area', value: 'reception_area', cost: 45000, normalRate: 500, luxuryRate: 950, icon: 'people', description: 'Modern reception area design', category: 'commercial' },
  { addon_id: 'conference_room', label: 'Conference Room', value: 'conference_room', cost: 60000, normalRate: 550, luxuryRate: 1000, icon: 'people-circle', description: 'Professional conference room setup', category: 'commercial' },
  { addon_id: 'workstations', label: 'Workstations', value: 'workstations', cost: 35000, normalRate: 400, luxuryRate: 800, icon: 'desktop', description: 'Ergonomic workstation design', category: 'commercial' },
  
  // Office Services
  { addon_id: 'executive_cabin', label: 'Executive Cabin', value: 'executive_cabin', cost: 75000, normalRate: 550, luxuryRate: 1050, icon: 'person', description: 'Premium executive office design', category: 'office' },
  { addon_id: 'meeting_room', label: 'Meeting Room', value: 'meeting_room', cost: 55000, normalRate: 500, luxuryRate: 950, icon: 'chatbubbles', description: 'Professional meeting room setup', category: 'office' },
  { addon_id: 'pantry_area', label: 'Pantry Area', value: 'pantry_area', cost: 25000, normalRate: 350, luxuryRate: 650, icon: 'cafe', description: 'Functional pantry design', category: 'office' },
  { addon_id: 'waiting_area', label: 'Waiting Area', value: 'waiting_area', cost: 30000, normalRate: 400, luxuryRate: 750, icon: 'hourglass', description: 'Comfortable waiting area design', category: 'office' },
];

// Service-specific questions for Individual Services mode
interface ServiceQuestion {
  key: string;
  label: string;
  type: 'select' | 'number' | 'toggle';
  options?: string[];
}

const SERVICE_QUESTIONS: { [serviceId: string]: ServiceQuestion[] } = {
  // Residential
  kitchen: [
    { key: 'layout', label: 'Kitchen Layout', type: 'select', options: ['Straight', 'L-Shaped', 'U-Shaped', 'Parallel', 'Island'] },
    { key: 'countertop', label: 'Countertop Material', type: 'select', options: ['Granite', 'Marble', 'Quartz', 'Laminate'] },
    { key: 'chimney_hob', label: 'Chimney & Hob Required', type: 'toggle' },
    { key: 'cabinets', label: 'No. of Cabinets (approx)', type: 'number' },
  ],
  wardrobe: [
    { key: 'wardrobe_type', label: 'Wardrobe Type', type: 'select', options: ['Sliding Door', 'Hinged Door', 'Walk-in Closet', 'Open Wardrobe'] },
    { key: 'num_wardrobes', label: 'Number of Wardrobes', type: 'number' },
    { key: 'mirror', label: 'Mirror Required', type: 'toggle' },
    { key: 'loft', label: 'Loft Storage Required', type: 'toggle' },
  ],
  living_room: [
    { key: 'false_ceiling', label: 'False Ceiling Required', type: 'toggle' },
    { key: 'tv_unit_needed', label: 'TV Unit Needed', type: 'toggle' },
    { key: 'sofa_seating', label: 'Sofa Seating Capacity', type: 'select', options: ['3-Seater', '5-Seater', '7-Seater', 'L-Shaped Sofa'] },
    { key: 'shoe_rack', label: 'Shoe Rack / Foyer Unit', type: 'toggle' },
  ],
  bedroom: [
    { key: 'bed_size', label: 'Bed Size', type: 'select', options: ['Single', 'Queen', 'King'] },
    { key: 'num_bedrooms', label: 'Number of Bedrooms', type: 'number' },
    { key: 'storage_bed', label: 'Storage Bed Required', type: 'toggle' },
    { key: 'dressing_table', label: 'Dressing Table Needed', type: 'toggle' },
    { key: 'study_table', label: 'Study Table Needed', type: 'toggle' },
  ],
  tv_unit: [
    { key: 'tv_type', label: 'TV Unit Type', type: 'select', options: ['Wall-Mounted', 'Floor Standing', 'Entertainment Console'] },
    { key: 'length_ft', label: 'Unit Length (in feet)', type: 'number' },
    { key: 'storage_underneath', label: 'Storage Drawers Needed', type: 'toggle' },
    { key: 'backlight', label: 'LED Backlighting', type: 'toggle' },
  ],
  wall_mod: [
    { key: 'wall_treatment', label: 'Wall Treatment Type', type: 'select', options: ['Texture Paint', 'Wallpaper', 'PVC Panels', 'Stone Cladding', 'Wall Moulding'] },
    { key: 'accent_wall_only', label: 'Accent Wall Only', type: 'toggle' },
    { key: 'num_walls', label: 'Number of Walls', type: 'number' },
  ],
  balcony: [
    { key: 'balcony_type', label: 'Balcony Style', type: 'select', options: ['Open Balcony', 'Glass Enclosed', 'Semi-Covered'] },
    { key: 'seating', label: 'Seating Area Needed', type: 'toggle' },
    { key: 'planters', label: 'Planter / Garden Area', type: 'toggle' },
    { key: 'flooring', label: 'Flooring Type', type: 'select', options: ['Wooden Deck', 'Tiles', 'Artificial Grass', 'Stone'] },
  ],
  // Commercial
  office_interior: [
    { key: 'num_employees', label: 'Number of Employees', type: 'number' },
    { key: 'layout_type', label: 'Office Layout', type: 'select', options: ['Open Plan', 'Cubicle Based', 'Mix of Cabins & Open'] },
    { key: 'server_room', label: 'Server / IT Room Needed', type: 'toggle' },
    { key: 'breakout_zone', label: 'Breakout / Lounge Zone', type: 'toggle' },
  ],
  reception_area: [
    { key: 'seating_capacity', label: 'Visitor Seating Capacity', type: 'number' },
    { key: 'reception_desk', label: 'Reception Desk Style', type: 'select', options: ['Straight Desk', 'Curved Desk', 'L-Shaped Desk'] },
    { key: 'brand_wall', label: 'Brand / Logo Wall', type: 'toggle' },
    { key: 'display_area', label: 'Product Display Area', type: 'toggle' },
  ],
  conference_room: [
    { key: 'seating_capacity', label: 'Seating Capacity', type: 'number' },
    { key: 'projector_screen', label: 'Projector / Screen Required', type: 'toggle' },
    { key: 'video_conf', label: 'Video Conferencing Setup', type: 'toggle' },
    { key: 'whiteboard', label: 'Whiteboard / Writing Wall', type: 'toggle' },
  ],
  workstations: [
    { key: 'num_workstations', label: 'Number of Workstations', type: 'number' },
    { key: 'partition_type', label: 'Partition Type', type: 'select', options: ['No Partition', 'Half-Height Partition', 'Full-Height Partition', 'Glass Partition'] },
    { key: 'per_seat_storage', label: 'Storage Per Seat Needed', type: 'toggle' },
    { key: 'cable_management', label: 'Cable Management Tray', type: 'toggle' },
  ],
  // Office
  executive_cabin: [
    { key: 'cabin_size', label: 'Cabin Size Preference', type: 'select', options: ['Small (80-100 sqft)', 'Medium (100-150 sqft)', 'Large (150-250 sqft)'] },
    { key: 'discussion_table', label: 'Discussion Table Inside', type: 'toggle' },
    { key: 'personal_washroom', label: 'Attached Washroom', type: 'toggle' },
    { key: 'bookshelf', label: 'Bookshelf / Display Unit', type: 'toggle' },
  ],
  meeting_room: [
    { key: 'seating_capacity', label: 'Seating Capacity', type: 'number' },
    { key: 'av_equipment', label: 'AV Equipment Required', type: 'toggle' },
    { key: 'glass_partition', label: 'Glass Partitions', type: 'toggle' },
    { key: 'table_shape', label: 'Table Shape', type: 'select', options: ['Rectangular', 'Oval', 'Round', 'Boardroom Style'] },
  ],
  pantry_area: [
    { key: 'num_users', label: 'No. of Users (approx)', type: 'number' },
    { key: 'microwave_oven', label: 'Microwave / Oven Needed', type: 'toggle' },
    { key: 'dining_area', label: 'Dining Seating Area', type: 'toggle' },
    { key: 'vending_machine', label: 'Vending Machine Space', type: 'toggle' },
  ],
  waiting_area: [
    { key: 'seating_capacity', label: 'Seating Capacity', type: 'number' },
    { key: 'display_screen', label: 'Display Screen Area', type: 'toggle' },
    { key: 'refreshment', label: 'Refreshment Counter', type: 'toggle' },
    { key: 'magazine_rack', label: 'Magazine / Reading Rack', type: 'toggle' },
  ],
};

interface PropertyType {
  property_type_id: string;
  label: string;
  value: string;
  rate_per_sqft: number;
  premium_rate?: number;
  luxury_rate?: number;
  icon: string;
}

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
  normalRate: number;
  luxuryRate: number;
  icon: string;
  description: string;
  category: string;
}

interface ServiceDetail {
  sqft: string;
  quality: 'normal' | 'luxury';
  answers: { [key: string]: string };
}

export default function QuotationCalculatorScreen() {
  const router = useRouter();
  
  // Email + OTP verification gate
  const [isVerified, setIsVerified] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyName, setVerifyName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);

  // Step tracking
  const [currentStep, setCurrentStep] = useState(1);
  
  // Step 1: Design Type selection
  const [mode, setMode] = useState<'full' | 'services' | ''>('');
  
  // Step 2: Project Type
  const [projectType, setProjectType] = useState('');
  
  // Step 3: Area & Configuration
  const [squareFeet, setSquareFeet] = useState('');
  const [designScope, setDesignScope] = useState('');
  const [customPropertyType, setCustomPropertyType] = useState('');
  
  // Step 4: Interior Quality
  const [designType, setDesignType] = useState('');
  
  // Individual Services Mode
  const [servicePropertyType, setServicePropertyType] = useState('');
  const [serviceDetails, setServiceDetails] = useState<{ [key: string]: ServiceDetail }>({});
  
  // Common states
  const [propertyType, setPropertyType] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [quotation, setQuotation] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Submit modal states
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // Dynamic data from API
  const [propertyTypes, setPropertyTypes] = useState<PropertyType[]>([]);
  const [designTypes, setDesignTypes] = useState<DesignType[]>([]);
  const [services, setServices] = useState<AddOn[]>([]);

  useEffect(() => {
    fetchPricingData();
  }, []);

  // OTP countdown timer
  useEffect(() => {
    if (otpTimer > 0) {
      const interval = setInterval(() => setOtpTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [otpTimer]);

  const handleSendOtp = async () => {
    if (!verifyEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verifyEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    if (!verifyName.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }
    setSendingOtp(true);
    try {
      await axios.post(`${API_URL}/api/otp/send`, {
        email: verifyEmail,
        purpose: 'phone_verification',
      });

      setOtpSent(true);
      setOtpTimer(60);
      Alert.alert('OTP Sent', `OTP sent to ${verifyEmail}`);
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length < 6) {
      Alert.alert('Error', 'Please enter the 6-digit OTP');
      return;
    }
    setVerifyingOtp(true);
    try {
      await axios.post(`${API_URL}/api/otp/verify`, {
        email: verifyEmail,
        otp: otpCode,
        purpose: 'phone_verification',
      });
      setIsVerified(true);
      // Pre-fill customer details for later submission
      setCustomerName(verifyName);
      setCustomerEmail(verifyEmail);

      // Save lead info so admin can see even if user doesn't submit quotation
      try {
        await axios.post(`${API_URL}/api/admin/leads`, {
          name: verifyName,
          email: verifyEmail,
        });
      } catch (e) {
        // Silently fail - lead saving is non-critical
      }
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.detail || 'Invalid OTP');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const fetchPricingData = async () => {
    try {
      const [propRes, designRes, servicesRes] = await Promise.all([
        axios.get(`${API_URL}/api/pricing/property-types`), 
        axios.get(`${API_URL}/api/pricing/design-types`),
        axios.get(`${API_URL}/api/pricing/addons`),
      ]);
      
      setPropertyTypes(propRes.data);
      setDesignTypes(designRes.data);
      setServices(servicesRes.data);
    } catch (error) {
      console.error('Error fetching pricing:', error);
      Alert.alert('Error', 'Failed to load pricing data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to get rate based on property and design type
  const getRateForPropertyAndDesign = (property: PropertyType, design: string): number => {
    if (design === 'premium' && property.premium_rate) {
      return property.premium_rate;
    } else if (design === 'luxury' && property.luxury_rate) {
      return property.luxury_rate;
    }
    return property.rate_per_sqft; // Basic rate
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
      if (isNaN(sqft) || sqft <= 0) {
        Alert.alert('Error', 'Please enter a valid area');
        return;
      }

      // Find the design scope from hardcoded DESIGN_SCOPES
      const scopeObj = DESIGN_SCOPES.find((s) => s.value === designScope);
      if (!scopeObj) {
        Alert.alert('Error', 'Please select a design scope');
        return;
      }

      // Get the rate based on design type
      let ratePerSqft = scopeObj.rate_per_sqft;
      if (designType === 'premium' && scopeObj.premium_rate) {
        ratePerSqft = scopeObj.premium_rate;
      } else if (designType === 'luxury' && scopeObj.luxury_rate) {
        ratePerSqft = scopeObj.luxury_rate;
      }

      let baseCost = sqft * ratePerSqft;

      let servicesCost = 0;
      selectedServices.forEach((serviceId) => {
        const service = SERVICES_LIST.find((s) => s.value === serviceId);
        if (service) {
          servicesCost += service.cost;
        }
      });

      setQuotation(baseCost + servicesCost);
      setShowResultModal(true);
    } else {
      if (selectedServices.length === 0) {
        Alert.alert('Error', 'Please select at least one service');
        return;
      }

      // Check all selected services have sqft filled
      for (const serviceId of selectedServices) {
        const detail = serviceDetails[serviceId];
        const service = SERVICES_LIST.find((s) => s.value === serviceId);
        if (!detail || !detail.sqft || parseFloat(detail.sqft) <= 0) {
          Alert.alert('Error', `Please enter square feet for ${service?.label || serviceId}`);
          return;
        }
      }

      let totalCost = 0;
      selectedServices.forEach((serviceId) => {
        const service = SERVICES_LIST.find((s) => s.value === serviceId);
        if (service) {
          totalCost += getServiceCost(service);
        }
      });

      setQuotation(totalCost);
      setShowResultModal(true);
    }
  };

  const toggleService = (value: string) => {
    if (selectedServices.includes(value)) {
      setSelectedServices(selectedServices.filter((s) => s !== value));
      // Remove details when deselected
      const newDetails = { ...serviceDetails };
      delete newDetails[value];
      setServiceDetails(newDetails);
    } else {
      setSelectedServices([...selectedServices, value]);
      // Initialize details with defaults
      setServiceDetails({
        ...serviceDetails,
        [value]: { sqft: '', quality: 'normal', answers: {} },
      });
    }
  };

  const updateServiceDetail = (serviceId: string, field: keyof ServiceDetail, val: string) => {
    setServiceDetails({
      ...serviceDetails,
      [serviceId]: {
        ...serviceDetails[serviceId],
        [field]: val,
      },
    });
  };

  const updateServiceAnswer = (serviceId: string, questionKey: string, val: string) => {
    setServiceDetails({
      ...serviceDetails,
      [serviceId]: {
        ...serviceDetails[serviceId],
        answers: {
          ...serviceDetails[serviceId]?.answers,
          [questionKey]: val,
        },
      },
    });
  };

  const getServiceCost = (service: AddOn): number => {
    const detail = serviceDetails[service.value];
    if (!detail || !detail.sqft) return 0;
    const sqft = parseFloat(detail.sqft);
    if (isNaN(sqft) || sqft <= 0) return 0;
    const rate = detail.quality === 'luxury' ? service.luxuryRate : service.normalRate;
    return sqft * rate;
  };

  const handleWhatsAppShare = async () => {
    let message = `Hi! I used your quotation calculator.\n\n`;

    if (mode === 'full') {
      const property = propertyTypes.find((p) => p.value === projectType);
      const design = designTypes.find((d) => d.value === designType);
      const scope = DESIGN_SCOPES.find((s) => s.value === designScope);
      
      message += `*Full Design Quote:*\n`;
      message += `- Project Type: ${property?.label || projectType}\n`;
      message += `- Area: ${squareFeet} sq ft\n`;
      message += `- Design Scope: ${scope?.label}\n`;
      message += `- Interior Quality: ${design?.label}\n`;
    } else {
      message += `*Individual Services Quote:*\n`;
    }

    if (selectedServices.length > 0) {
      message += `\n*Selected Services:*\n`;
      selectedServices.forEach((serviceId) => {
        const service = SERVICES_LIST.find((s) => s.value === serviceId);
        if (service) {
          const detail = serviceDetails[serviceId];
          if (detail && detail.sqft) {
            const cost = getServiceCost(service);
            message += `- ${service.label}: ${detail.sqft} sqft, ${detail.quality === 'luxury' ? 'Luxury' : 'Normal'} = ₹${cost.toLocaleString('en-IN')}\n`;
            // Include service-specific answers
            if (detail.answers && Object.keys(detail.answers).length > 0) {
              const questions = SERVICE_QUESTIONS[serviceId];
              if (questions) {
                questions.forEach((q) => {
                  if (detail.answers[q.key]) {
                    message += `  • ${q.label}: ${detail.answers[q.key]}\n`;
                  }
                });
              }
            }
          } else {
            message += `- ${service.label}: ₹${service.cost.toLocaleString('en-IN')}\n`;
          }
        }
      });
    }

    message += `\n*Total Estimated Cost: ₹${quotation.toLocaleString('en-IN')}*\n\n`;
    message += `I'd like to discuss this project further.`;

    const whatsappUrl = `https://wa.me/918448333561?text=${encodeURIComponent(message)}`;
    
    // For web, use window.open for better compatibility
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
    if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
      Alert.alert('Error', 'Please enter your name, phone and email');
      return;
    }

    if (customerPhone.length < 10) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }

    setSubmitting(true);
    try {
      const selectedServicesList = selectedServices.map((serviceId) => {
        const service = SERVICES_LIST.find((s) => s.value === serviceId);
        const detail = serviceDetails[serviceId];
        const cost = service ? getServiceCost(service) : 0;
        return {
          label: service?.label || '',
          value: serviceId,
          cost: cost || (service?.cost || 0),
          sqft: detail?.sqft || null,
          quality: detail?.quality || 'normal',
        };
      });

      const property = propertyTypes.find((p) => p.value === projectType);
      const design = designTypes.find((d) => d.value === designType);
      const scope = DESIGN_SCOPES.find((s) => s.value === designScope);
      
      // Use custom property type if "Others" is selected
      const finalPropertyType = projectType === 'others' 
        ? customPropertyType || 'Custom Property'
        : property?.label || null;

      await axios.post(`${API_URL}/api/quotations`, {
        name: customerName,
        phone: customerPhone,
        email: customerEmail,
        mode: mode,
        design_scope: scope?.label || null,
        project_type: finalPropertyType,
        interior_quality: design?.label || null,
        square_feet: mode === 'full' ? parseInt(squareFeet) : null,
        services: selectedServicesList,
        total: quotation,
      });

      setShowSubmitModal(false);
      setSubmitting(false);

      // Mark lead as quotation submitted
      try {
        await axios.post(`${API_URL}/api/admin/leads`, {
          name: customerName,
          phone: customerPhone,
          quotation_submitted: true,
        });
      } catch (e) {
        // Non-critical
      }
      
      // Navigate to success page with quote amount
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

  // Phone + OTP Verification Gate
  if (!isVerified) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verify Your Email</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.verifyCard}>
            <View style={styles.verifyIconContainer}>
              <Ionicons name="shield-checkmark" size={48} color="#4A90E2" />
            </View>
            <Text style={styles.verifyTitle}>Quick Verification</Text>
            <Text style={styles.verifySubtitle}>
              Enter your name and email to get your personalized quotation
            </Text>

            <View style={styles.verifyInputGroup}>
              <Text style={styles.verifyLabel}>Your Name <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.verifyInput}
                value={verifyName}
                onChangeText={setVerifyName}
                placeholder="Enter your full name"
                placeholderTextColor="#999"
                autoCapitalize="words"
              />
            </View>

            <View style={styles.verifyInputGroup}>
              <Text style={styles.verifyLabel}>Email Address <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.verifyInput}
                value={verifyEmail}
                onChangeText={setVerifyEmail}
                placeholder="Enter your email address"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!otpSent}
              />
            </View>

            {!otpSent ? (
              <TouchableOpacity
                style={[styles.verifyButton, sendingOtp && { opacity: 0.6 }]}
                onPress={handleSendOtp}
                disabled={sendingOtp}
              >
                {sendingOtp ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="send" size={18} color="#fff" />
                    <Text style={styles.verifyButtonText}>Send OTP</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <>
                <View style={styles.verifyInputGroup}>
                  <Text style={styles.verifyLabel}>Enter OTP <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={[styles.verifyInput, styles.otpInput]}
                    value={otpCode}
                    onChangeText={(text) => setOtpCode(text.replace(/[^0-9]/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#999"
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.verifyButton, verifyingOtp && { opacity: 0.6 }]}
                  onPress={handleVerifyOtp}
                  disabled={verifyingOtp}
                >
                  {verifyingOtp ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={18} color="#fff" />
                      <Text style={styles.verifyButtonText}>Verify & Continue</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.resendButton}
                  onPress={handleSendOtp}
                  disabled={otpTimer > 0 || sendingOtp}
                >
                  <Text style={[styles.resendText, otpTimer > 0 && { color: '#999' }]}>
                    {otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.changeNumberButton}
                  onPress={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setOtpTimer(0);
                  }}
                >
                  <Ionicons name="create-outline" size={16} color="#4A90E2" />
                  <Text style={styles.changeNumberText}>Change Email</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.infoCard}>
          <Ionicons name="calculator" size={40} color="#4A90E2" />
          <Text style={styles.infoTitle}>Instant Cost Estimate</Text>
          <Text style={styles.infoText}>
            Get accurate pricing for your interior design needs
          </Text>
        </View>

        {/* Mode Selection Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, mode === 'full' && styles.tabActive]}
            onPress={() => {
              setMode('full');
              setShowResultModal(false);
              setSelectedServices([]); // Clear services when switching to Full Design
            }}
          >
            <Ionicons 
              name="home" 
              size={20} 
              color={mode === 'full' ? '#fff' : '#666'} 
            />
            <Text style={[styles.tabText, mode === 'full' && styles.tabTextActive]}>
              Full Design
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, mode === 'services' && styles.tabActive]}
            onPress={() => {
              setMode('services');
              setShowResultModal(false);
            }}
          >
            <Ionicons 
              name="list" 
              size={20} 
              color={mode === 'services' ? '#fff' : '#666'} 
            />
            <Text style={[styles.tabText, mode === 'services' && styles.tabTextActive]}>
              Individual Services
            </Text>
          </TouchableOpacity>
        </View>

        {/* Full Design Mode */}
        {mode === 'full' && (
          <>
            {/* Property Type - At the top */}

            {/* Design Type */}
            <View style={styles.section}>
              <Text style={styles.label}>
                Design Type <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.chipsContainer}>
                {DESIGN_TYPE_OPTIONS.map((type) => (
                  <TouchableOpacity
                    key={type.value}
                    style={[
                      styles.chip,
                      designType === type.value && styles.chipSelected,
                    ]}
                    onPress={() => setDesignType(type.value)}
                  >
                    <Ionicons
                      name={getIconName(type.icon)}
                      size={16}
                      color={designType === type.value ? '#fff' : '#666'}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        designType === type.value && styles.chipTextSelected,
                      ]}
                    >
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Area & Configuration Section */}
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>Area & Configuration</Text>
              
              <Text style={styles.label}>
               Super area (Square Feet) <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={squareFeet}
                onChangeText={setSquareFeet}
                placeholder="Enter area in sq ft"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />

              {/* Configuration - Design Scope */}
              <Text style={[styles.label, { marginTop: 16 }]}>
                Design Scope <Text style={styles.required}>*</Text>
              </Text>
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
                    <Text
                      style={[
                        styles.chipText,
                        designScope === scope.value && styles.chipTextSelected,
                      ]}
                    >
                      {scope.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        )}

            {/* Services Selection - Only for Individual Services mode */}
        {mode === 'services' && (
          <>
            {/* Property Type Selection for Services */}
            <View style={styles.section}>
              <Text style={styles.label}>
                Property Type <Text style={styles.required}>*</Text>
              </Text>
              <Text style={styles.helperText}>
                Select the type of property for your services
              </Text>
              <View style={styles.chipsContainer}>
                {DESIGN_SCOPES.map((scope) => (
                  <TouchableOpacity
                    key={scope.value}
                    style={[
                      styles.chip,
                      servicePropertyType === scope.value && styles.chipSelected,
                    ]}
                    onPress={() => setServicePropertyType(scope.value)}
                  >
                    <Ionicons
                      name={getIconName(scope.icon)}
                      size={16}
                      color={servicePropertyType === scope.value ? '#fff' : '#666'}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        servicePropertyType === scope.value && styles.chipTextSelected,
                      ]}
                    >
                      {scope.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Services Selection */}
            {servicePropertyType && (
              <View style={styles.section}>
                <Text style={styles.label}>
                  Select Services <Text style={styles.required}>*</Text>
                </Text>
                <Text style={styles.helperText}>
                  Choose the specific services you need for {DESIGN_SCOPES.find(s => s.value === servicePropertyType)?.label}
                </Text>
                <View style={styles.servicesContainer}>
                  {SERVICES_LIST.filter(service => service.category === servicePropertyType).map((service) => {
                    const isSelected = selectedServices.includes(service.value);
                    const detail = serviceDetails[service.value];
                    const cost = getServiceCost(service);
                    const serviceImage = (SERVICE_IMAGES as { [key: string]: any })[service.value];
                    return (
                      <View key={service.value} style={[styles.serviceCard, isSelected && styles.serviceCardSelected]}>
                        <TouchableOpacity onPress={() => toggleService(service.value)}>
                          <View style={styles.serviceHeader}>
                            <View style={styles.serviceLeft}>
                              <Ionicons
                                name={isSelected ? 'checkbox' : 'square-outline'}
                                size={24}
                                color={isSelected ? '#4A90E2' : '#999'}
                              />
                              {serviceImage && (
                                <Image source={serviceImage} style={{ width: 48, height: 48, marginRight: 8 }} resizeMode="contain" />
                              )}
                              <View style={styles.serviceInfo}>
                                <Text style={styles.serviceLabel}>{service.label}</Text>
                                <Text style={styles.serviceDescription}>{service.description}</Text>
                                <Text style={styles.serviceRateInfo}>
                                  Normal: ₹{service.normalRate}/sqft  |  Luxury: ₹{service.luxuryRate}/sqft
                                </Text>
                              </View>
                            </View>
                            {isSelected && cost > 0 && (
                              <Text style={styles.serviceCost}>
                                {formatCurrency(cost)}
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>

                        {/* Expanded inputs when selected */}
                        {isSelected && detail && (
                          <View style={styles.serviceExpandedSection}>
                            <View style={styles.serviceInputRow}>
                              <Text style={styles.serviceInputLabel}>Area (sq ft)</Text>
                              <TextInput
                                style={styles.serviceInput}
                                value={detail.sqft}
                                onChangeText={(val) => updateServiceDetail(service.value, 'sqft', val)}
                                placeholder="Enter sq ft"
                                placeholderTextColor="#999"
                                keyboardType="numeric"
                              />
                            </View>
                            <View style={styles.serviceInputRow}>
                              <Text style={styles.serviceInputLabel}>Quality</Text>
                              <View style={styles.qualityChips}>
                                <TouchableOpacity
                                  style={[
                                    styles.qualityChip,
                                    detail.quality === 'normal' && styles.qualityChipSelected,
                                  ]}
                                  onPress={() => updateServiceDetail(service.value, 'quality', 'normal')}
                                >
                                  <Ionicons name="star-outline" size={14} color={detail.quality === 'normal' ? '#fff' : '#666'} />
                                  <Text style={[styles.qualityChipText, detail.quality === 'normal' && styles.qualityChipTextSelected]}>Normal</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[
                                    styles.qualityChip,
                                    detail.quality === 'luxury' && styles.qualityChipLuxurySelected,
                                  ]}
                                  onPress={() => updateServiceDetail(service.value, 'quality', 'luxury')}
                                >
                                  <Ionicons name="star" size={14} color={detail.quality === 'luxury' ? '#fff' : '#D4A017'} />
                                  <Text style={[styles.qualityChipText, detail.quality === 'luxury' && styles.qualityChipTextSelected]}>Luxury</Text>
                                </TouchableOpacity>
                              </View>
                            </View>

                            {/* Service-specific questions */}
                            {SERVICE_QUESTIONS[service.value] && (
                              <View style={styles.serviceQuestionsSection}>
                                <Text style={styles.serviceQuestionsTitle}>Additional Details</Text>
                                {SERVICE_QUESTIONS[service.value].map((question) => (
                                  <View key={question.key} style={styles.serviceQuestionRow}>
                                    <Text style={styles.serviceQuestionLabel}>{question.label}</Text>
                                    {question.type === 'select' && question.options && (
                                      <View style={styles.serviceSelectOptions}>
                                        {question.options.map((option) => (
                                          <TouchableOpacity
                                            key={option}
                                            style={[
                                              styles.serviceSelectChip,
                                              detail.answers?.[question.key] === option && styles.serviceSelectChipActive,
                                            ]}
                                            onPress={() => updateServiceAnswer(service.value, question.key, option)}
                                          >
                                            <Text style={[
                                              styles.serviceSelectChipText,
                                              detail.answers?.[question.key] === option && styles.serviceSelectChipTextActive,
                                            ]}>
                                              {option}
                                            </Text>
                                          </TouchableOpacity>
                                        ))}
                                      </View>
                                    )}
                                    {question.type === 'number' && (
                                      <TextInput
                                        style={styles.serviceQuestionInput}
                                        value={detail.answers?.[question.key] || ''}
                                        onChangeText={(val) => updateServiceAnswer(service.value, question.key, val)}
                                        placeholder="Enter number"
                                        placeholderTextColor="#999"
                                        keyboardType="numeric"
                                      />
                                    )}
                                    {question.type === 'toggle' && (
                                      <View style={styles.serviceToggleRow}>
                                        <TouchableOpacity
                                          style={[
                                            styles.serviceToggleChip,
                                            detail.answers?.[question.key] === 'Yes' && styles.serviceToggleYes,
                                          ]}
                                          onPress={() => updateServiceAnswer(service.value, question.key, 'Yes')}
                                        >
                                          <Text style={[
                                            styles.serviceToggleText,
                                            detail.answers?.[question.key] === 'Yes' && styles.serviceToggleTextActive,
                                          ]}>Yes</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                          style={[
                                            styles.serviceToggleChip,
                                            detail.answers?.[question.key] === 'No' && styles.serviceToggleNo,
                                          ]}
                                          onPress={() => updateServiceAnswer(service.value, question.key, 'No')}
                                        >
                                          <Text style={[
                                            styles.serviceToggleText,
                                            detail.answers?.[question.key] === 'No' && styles.serviceToggleTextActive,
                                          ]}>No</Text>
                                        </TouchableOpacity>
                                      </View>
                                    )}
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </>
        )}

        <TouchableOpacity
          style={styles.calculateButton}
          onPress={calculateQuotation}
        >
          <Ionicons name="calculator" size={20} color="#fff" />
          <Text style={styles.calculateButtonText}>Calculate Quote</Text>
        </TouchableOpacity>

      {/* Result Modal */}
      <Modal
        visible={showResultModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowResultModal(false)}
      >
        <View style={[styles.modalOverlay, { justifyContent: 'center' }]}>
          <View style={styles.resultModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Your Quote</Text>
              <TouchableOpacity onPress={() => setShowResultModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.resultTitle}>Estimated Quote</Text>
            <Text style={styles.resultAmount}>
              {formatCurrency(quotation)}
            </Text>
            <Text style={styles.resultNote}>
              * This is an approximate estimate. Final cost may vary based on actual 
              requirements, materials, and site conditions.
            </Text>

            {/* Submit Quote Button - Primary Action */}
            <TouchableOpacity
              style={styles.submitQuoteButton}
              onPress={() => {
                setShowResultModal(false);
                setShowSubmitModal(true);
              }}
            >
              <Ionicons name="send" size={20} color="#fff" />
              <Text style={styles.submitQuoteButtonText}>Submit Quote & Get Callback</Text>
            </TouchableOpacity>

            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={styles.whatsappButton}
                onPress={() => {
                  setShowResultModal(false);
                  handleWhatsAppShare();
                }}
              >
                <Ionicons name="logo-whatsapp" size={20} color="#fff" />
                <Text style={styles.whatsappButtonText}>WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.callButton} 
                onPress={() => {
                  setShowResultModal(false);
                  handleCallNow();
                }}
              >
                <Ionicons name="call" size={20} color="#4A90E2" />
                <Text style={styles.callButtonText}>Call Now</Text>
              </TouchableOpacity>
            </View>

           <TouchableOpacity
  style={styles.bookButton}
  onPress={() => {
    setShowResultModal(false);
    router.push('/book-consultation');
  }}
>
  <Ionicons name="calendar" size={20} color="#fff" />
  <Text style={styles.bookButtonText}>
    Book Free Consultation
  </Text>
</TouchableOpacity>
          </View>
        </View>
      </Modal>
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

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Email *</Text>
              <TextInput
                style={styles.modalInput}
                value={customerEmail}
                onChangeText={setCustomerEmail}
                placeholder="Enter your email address"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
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
  content: {
    padding: 16,
  },
  infoCard: {
    backgroundColor: '#E3F2FD',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
  },
  tabActive: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  tabTextActive: {
    color: '#fff',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#4A90E2',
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
    marginTop: -8,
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
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  optionCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  optionCardSelected: {
    borderColor: '#4A90E2',
    backgroundColor: '#E3F2FD',
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  optionLabelSelected: {
    color: '#4A90E2',
  },
  optionRate: {
    fontSize: 12,
    color: '#666',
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
  serviceRateInfo: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },
  serviceCost: {
    fontSize: 16,
    color: '#4A90E2',
    fontWeight: 'bold',
  },
  serviceExpandedSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 12,
  },
  serviceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  serviceInputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#555',
    width: 90,
  },
  serviceInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#333',
  },
  qualityChips: {
    flex: 1,
    flexDirection: 'row',
    gap: 10,
  },
  qualityChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  qualityChipSelected: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },
  qualityChipLuxurySelected: {
    backgroundColor: '#D4A017',
    borderColor: '#D4A017',
  },
  qualityChipText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  qualityChipTextSelected: {
    color: '#fff',
  },
  serviceQuestionsSection: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
    borderStyle: 'dashed' as any,
  },
  serviceQuestionsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A90E2',
    marginBottom: 10,
    textTransform: 'uppercase' as any,
    letterSpacing: 0.5,
  },
  serviceQuestionRow: {
    marginBottom: 12,
  },
  serviceQuestionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginBottom: 6,
  },
  serviceSelectOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  serviceSelectChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  serviceSelectChipActive: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },
  serviceSelectChipText: {
    fontSize: 12,
    color: '#555',
    fontWeight: '500',
  },
  serviceSelectChipTextActive: {
    color: '#fff',
  },
  serviceQuestionInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#333',
    width: 140,
  },
  serviceToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  serviceToggleChip: {
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  serviceToggleYes: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  serviceToggleNo: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  serviceToggleText: {
    fontSize: 13,
    color: '#555',
    fontWeight: '500',
  },
  serviceToggleTextActive: {
    color: '#fff',
  },
  calculateButton: {
    flexDirection: 'row',
    backgroundColor: '#4A90E2',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  calculateButtonText: {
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
  },
  resultTitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  resultAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#4CAF50',
    textAlign: 'center',
    marginBottom: 16,
  },
  resultNote: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 20,
    lineHeight: 18,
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
    gap: 8,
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
    gap: 8,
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
  paddingVertical: 16,
  borderRadius: 14,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  marginTop: 8,

  elevation: 6,
  shadowColor: '#FF9800',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.3,
  shadowRadius: 6,
},

bookButtonText: {
  color: '#fff',
  fontSize: 16,
  fontWeight: '700',
  letterSpacing: 0.4,
  flexShrink: 1,
},
  submitQuoteButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  submitQuoteButtonText: {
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
  resultModalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    margin: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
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
    paddingVertical: 16,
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
  // Phone + OTP Verification styles
  verifyCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  verifyIconContainer: {
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  verifyTitle: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: '#333',
    textAlign: 'center' as const,
    marginBottom: 8,
  },
  verifySubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center' as const,
    marginBottom: 24,
    lineHeight: 20,
  },
  verifyInputGroup: {
    marginBottom: 16,
  },
  verifyLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#333',
    marginBottom: 8,
  },
  verifyInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#FAFAFA',
  },
  phoneInputRow: {
    flexDirection: 'row' as const,
    gap: 8,
  },
  countryCode: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center' as const,
  },
  countryCodeText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#333',
  },
  phoneInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#FAFAFA',
    letterSpacing: 1,
  },
  otpInput: {
    textAlign: 'center' as const,
    fontSize: 20,
    letterSpacing: 2,
    fontWeight: '700' as const,
  },
  verifyButton: {
    flexDirection: 'row' as const,
    backgroundColor: '#4A90E2',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    marginTop: 8,
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600' as const,
  },
  resendButton: {
    alignItems: 'center' as const,
    paddingVertical: 12,
    marginTop: 8,
  },
  resendText: {
    fontSize: 14,
    color: '#4A90E2',
    fontWeight: '500' as const,
  },
  changeNumberButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
    paddingVertical: 8,
  },
  changeNumberText: {
    fontSize: 14,
    color: '#4A90E2',
    fontWeight: '500' as const,
  },
});