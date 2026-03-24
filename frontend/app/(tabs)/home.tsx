import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  FlatList,
  Modal,
  Animated,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';
import { API_URL } from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';


const LOGO_URL = 'https://customer-assets.emergentagent.com/job_lhasa-app/artifacts/bu69n9jb_WhatsApp%20Image%202024-06-07%20at%201.43.11%20AM.jpeg';
const { width: SCREEN_WIDTH } = Dimensions.get('window');


// Theme colors matching logo (purple/violet tones)
const COLORS = {
  primary: '#6B5B95',
  primaryDark: '#4A4063',
  primaryLight: '#F0ECF5',
  accent: '#B8A9C9',
  gold: '#C9A961',
  background: '#F8F7FA',
  white: '#FFFFFF',
  text: '#2D2D3A',
  textLight: '#6E6E7A',
  border: '#E8E6ED',
};

// Hero Slideshow Images - Service Offerings with Modern Indian Interiors
const HERO_SLIDES = [
  {
    id: 'residential',
    image: 'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg',
    title: 'Residential Interiors',
    subtitle: 'Complete home solutions for apartments & flats',
  },
  {
    id: 'commercial',
    image: 'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg',
    title: 'Commercial Interiors',
    subtitle: 'Offices, showrooms & retail designs',
  },
  {
    id: 'kitchen',
    image: 'https://images.pexels.com/photos/37347/office-sitting-room-executive-sitting.jpg',
    title: 'Kitchen Design',
    subtitle: 'Premium modular kitchen solutions',
  },
  {
    id: 'bedroom',
    image: 'https://images.pexels.com/photos/280232/pexels-photo-280232.jpeg',
    title: 'Bedroom Interiors',
    subtitle: 'Luxury bedrooms & wardrobes',
  },
  {
    id: 'hospitality',
    image: 'https://images.pexels.com/photos/4252513/pexels-photo-4252513.jpeg',
    title: 'Hospitality Design',
    subtitle: 'Restaurants, hotels & cafes',
  },
  {
    id: 'vastu',
    image: 'https://images.pexels.com/photos/19878527/pexels-photo-19878527.jpeg',
    title: 'Vastu Consultation',
    subtitle: 'Vastu compliant designs & remedies',
  },
];

// Trending Designs - From Lhasa Interiors Portfolio
const TRENDING_DESIGNS = [
  {
    id: '1',
    image: 'https://lhasainteriors.com/images/3.png',
    title: 'Living Room Design',
    category: 'Residential',
  },
  {
    id: '2',
    image: 'https://lhasainteriors.com/images/bedroom-2.jpg',
    title: 'Bedroom Interiors',
    category: 'Bedroom',
  },
  {
    id: '3',
    image: 'https://lhasainteriors.com/images/1.png',
    title: 'Kitchen Design',
    category: 'Kitchen',
  },
  {
    id: '4',
    image: 'https://lhasainteriors.com/images/commercial.jpg',
    title: 'Commercial Design',
    category: 'Office',
  },
];

// Service Categories - All Services from Lhasa Interiors Website (Unique Images)
const FULL_INTERIOR_SERVICES = [
  {
    id: '1',
    image: 'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg',
    title: 'Residential Interior',
  },
  {
    id: '2',
    image: 'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg',
    title: 'Commercial Interior',
  },
  {
    id: '3',
    image: 'https://images.pexels.com/photos/37347/office-sitting-room-executive-sitting.jpg',
    title: 'Office Interior',
  },
  {
    id: '4',
    image: 'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg',
    title: 'Villa Interior',
  },
  {
    id: '5',
    image: 'https://images.pexels.com/photos/19878527/pexels-photo-19878527.jpeg',
    title: 'Vastu Interior',
  },
    {
    id: '6',
    image: 'https://images.pexels.com/photos/19878527/pexels-photo-19878527.jpeg',
    title: 'Renovation & Remodeling',
  },
];
const ROOM_SERVICES = [
  {
    id: '1',
    image: 'https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg',
    title: 'Bedroom Design',
  },
  {
    id: '2',
    image: 'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg',
    title: 'Kitchen Design',
  },
  {
    id: '3',
    image: 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg',
    title: 'Living Room',
  },
  {
    id: '4',
    image: 'https://images.pexels.com/photos/262047/pexels-photo-262047.jpeg',
    title: 'Dining Room',
  },
  {
    id: '5',
    image: 'https://images.pexels.com/photos/1648771/pexels-photo-1648771.jpeg',
    title: 'Kids Room',
  },
  {
    id: '6',
    image: 'https://images.pexels.com/photos/3935337/pexels-photo-3935337.jpeg',
    title: 'Balcony Design',
  },
  {
    id: '7',
    image: 'https://images.pexels.com/photos/667838/pexels-photo-667838.jpeg',
    title: 'Pooja Room',
  },
  {
    id: '8',
    image: 'https://i.pinimg.com/736x/d9/3e/cc/d93eccf31850d379510e74f2ac3b41f7.jpg',
    title: 'Wardrobe Design',
  },
  {
    id: '9',
    image: 'https://images.pexels.com/photos/6585755/pexels-photo-6585755.jpeg',
    title: 'Bathroom Design',
  },
  {
    id: '10',
    image: 'https://images.pexels.com/photos/4145354/pexels-photo-4145354.jpeg',
    title: 'Study Room',
  },
];

// Portfolio/Gallery Images - From Lhasa Interiors
const PORTFOLIO_IMAGES = [
  {
    id: '1',
    image: 'https://lhasainteriors.com/images/3.png',
    title: 'Living Room Design',
  },
  {
    id: '2',
    image: 'https://lhasainteriors.com/images/bedroom-2.jpg',
    title: 'Bedroom Design',
  },
  {
    id: '3',
    image: 'https://lhasainteriors.com/images/1.png',
    title: 'Kitchen Interior',
  },
  {
    id: '4',
    image: 'https://lhasainteriors.com/images/Furniture21.jpg',
    title: 'Furniture Design',
  },
];

interface Service {
  design_type_id: string;
  title: string;
  description: string;
  icon: string;
  features: string[];
}

const MENU_ITEMS = [
  { label: 'Home', icon: 'home', route: '/(tabs)/home' },
  { label: 'About Us', icon: 'information-circle', route: '/about' },
  { label: 'Visit Store', icon: 'storefront', route: '/store' },
  { label: 'FAQs', icon: 'help-circle', route: '/faq' },
  { label: 'Client Reviews', icon: 'star', route: '/testimonials' },
  { label: 'Gallery', icon: 'images', route: '/(tabs)/gallery' },
  { label: 'Book Consultation', icon: 'calendar', route: '/book-consultation' },
  { label: 'Get Quote', icon: 'calculator', route: '/quotation-calculator' },
  { label: 'Vastu Consultation', icon: 'compass', route: '/vastu-consultation' },
  { label: 'Terms & Privacy', icon: 'document-text', route: '/terms' },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [menuVisible, setMenuVisible] = useState(false);
  const slideRef = useRef<FlatList>(null);
  const menuAnim = useRef(new Animated.Value(-300)).current;

  const openMenu = () => {
    setMenuVisible(true);
    Animated.timing(menuAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(menuAnim, {
      toValue: -300,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setMenuVisible(false));
  };

  const handleMenuPress = (route: string) => {
    closeMenu();
    setTimeout(() => router.push(route as any), 250);
  };

 const fetchData = async () => {
  try {
    const servicesRes = await axios.get(`${API_URL}/api/pricing/design-types`);

    // Pretty print response
    console.log("Services Response:\n", JSON.stringify(servicesRes.data, null, 2));

    setServices(servicesRes.data);

  } catch (error) {
    console.error("Error fetching data:", error);
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};

useEffect(() => {
  fetchData();
}, []);

  // Auto-scroll slideshow
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => {
        const next = (prev + 1) % HERO_SLIDES.length;
        try {
         slideRef.current?.scrollToIndex({
  index: next,
  animated: true
});
        } catch (e) {
          console.log('Scroll error:', e);
        }
        return next;
      });
    }, 3000); // Changed to 3 seconds for faster rotation

    return () => clearInterval(timer);
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const getIconName = (iconName: string): any => {
    const iconMap: { [key: string]: any } = {
      briefcase: 'briefcase',
      'color-palette': 'color-palette',
      location: 'location',
      'checkmark-circle': 'checkmark-circle',
      happy: 'happy',
      bulb: 'bulb',
      home: 'home',
      restaurant: 'restaurant',
      bed: 'bed',
      enter: 'enter',
    };
    return iconMap[iconName] || 'star';
  };

  const renderHeroSlide = ({ item }: { item: typeof HERO_SLIDES[0] }) => (
    <TouchableOpacity 
      style={styles.heroSlide}
      activeOpacity={0.9}
      onPress={() => router.push(`/service/${item.id}`)}
    >
      <Image source={{ uri: item.image }} style={styles.heroImage} />
      <LinearGradient
  colors={['rgba(0,0,0,0.1)','rgba(0,0,0,0.4)','rgba(0,0,0,0.7)']}
  style={styles.heroOverlay}
/>
      <View style={styles.heroContent}>
        <Text style={styles.heroTitle}>{item.title}</Text>
        <Text style={styles.heroSubtitle}>{item.subtitle}</Text>
        <View style={styles.heroViewMore}>
          <Text style={styles.heroViewMoreText}>Explore</Text>
          <Ionicons name="arrow-forward" size={14} color="#fff" />
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header with Logo */}
        <View style={styles.header}>
          {/* Hamburger Menu */}
          <TouchableOpacity style={styles.hamburger} onPress={openMenu}>
            <Ionicons name="menu" size={28} color={COLORS.primary} />
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.headerLogoSmall}>
            {!logoError ? (
              <Image 
                source={{ uri: LOGO_URL }}
                style={styles.headerLogoImage}
                resizeMode="contain"
                onError={() => setLogoError(true)}
              />
            ) : (
              <View style={styles.logoFallbackSmall}>
                <Text style={styles.logoTextSmall}>LHASA</Text>
              </View>
            )}
          </View>

          {/* Store Location */}
          <View style={styles.locationContainer}>
            <Ionicons name="location" size={16} color={COLORS.primary} />
            <Text style={styles.locationText}>Greater Noida West</Text>
          </View>

          {/* Login / User Name */}
          {isAuthenticated && user ? (
            <TouchableOpacity 
              style={styles.userNameButton}
              onPress={() => router.push('/profile')}
            >
              <Ionicons name="person-circle" size={28} color={COLORS.primary} />
              <Text style={styles.userNameText} numberOfLines={1}>{user.name}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.loginButton}
              onPress={() => router.push('/sign-in')}
            >
              <Ionicons name="person-circle" size={28} color={COLORS.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Greeting Section */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingTitle}>Welcome to Lhasa</Text>
          <Text style={styles.greetingSubtitle}>We are here to create spaces and making memories</Text>
        </View>

        {/* Hero Slideshow */}
        <View style={styles.heroContainer}>
          <FlatList
  ref={slideRef}
  data={HERO_SLIDES}
  renderItem={renderHeroSlide}
  keyExtractor={(item) => item.id}
  horizontal
  pagingEnabled
  showsHorizontalScrollIndicator={false}
  getItemLayout={(data, index) => ({
    length: SCREEN_WIDTH - 32,
    offset: (SCREEN_WIDTH - 32) * index,
    index,
  })}
  onMomentumScrollEnd={(e) => {
    const index = Math.round(
      e.nativeEvent.contentOffset.x / (SCREEN_WIDTH - 32)
    );
    setCurrentSlide(index);
  }}
/>
          {/* Slide Indicators */}
          <View style={styles.slideIndicators}>
            {HERO_SLIDES.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.slideIndicator,
                  currentSlide === index && styles.slideIndicatorActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* CTA Buttons */}
        <View style={styles.ctaContainer}>
          <TouchableOpacity 
            style={styles.ctaButton}
            onPress={() => router.push('/book-consultation')}
          >
  <Ionicons name="calendar" size={20} color="#fff" />
  <Text style={styles.ctaButtonText}>
    Book Free Consultation
  </Text>
</TouchableOpacity>
          <TouchableOpacity
            style={styles.ctaButtonOutline}
            onPress={() => router.push('/quotation-calculator')}
          >
            <Ionicons name="calculator" size={20} color="#B8860B" />
            <Text style={styles.ctaButtonOutlineText}>Get Quote</Text>
          </TouchableOpacity>
        </View>

        {/* Complete Interior Services */}
<View style={styles.section}>
  <Text style={styles.sectionTitle}>Complete Interior Services</Text>
  <Text style={styles.sectionSubtitle}>
    Full home and commercial interior solutions
  </Text>

  <View style={styles.servicesGrid}>
    {FULL_INTERIOR_SERVICES.map((service) => (
      <TouchableOpacity
        key={service.id}
        style={styles.serviceCategoryCard}
        onPress={() => router.push('/(tabs)/gallery')}
      >
        <Image
          source={{ uri: service.image }}
          style={styles.serviceCategoryImage}
        />
        <View style={styles.serviceCategoryOverlay}>
          <Text style={styles.serviceCategoryTitle}>
            {service.title}
          </Text>
        </View>
      </TouchableOpacity>
    ))}
  </View>
</View>

{/* Individual Room Services */}
<View style={styles.section}>
  <Text style={styles.sectionTitle}>Individual Interior Services</Text>
  <Text style={styles.sectionSubtitle}>
    Design individual spaces in your home
  </Text>

  <View style={styles.servicesGrid}>
    {ROOM_SERVICES.map((room) => (
      <TouchableOpacity
        key={room.id}
        style={styles.serviceCategoryCard}
        onPress={() => router.push('/(tabs)/gallery')}
      >
        <Image
          source={{ uri: room.image }}
          style={styles.serviceCategoryImage}
        />
        <View style={styles.serviceCategoryOverlay}>
          <Text style={styles.serviceCategoryTitle}>
            {room.title}
          </Text>
        </View>
      </TouchableOpacity>
    ))}
  </View>
</View>

        {/* Vastu Services Section */}
        <View style={styles.vastuSection}>
          <View style={styles.vastuHeader}>
            <Ionicons name="compass" size={32} color={COLORS.gold} />
            <Text style={styles.vastuTitle}>Vastu Compliant Interiors</Text>
          </View>
          <Text style={styles.vastuSubtitle}>
            Creating harmonious spaces aligned with Vastu Shastra principles
          </Text>
          
          <View style={styles.vastuFeatures}>
            <View style={styles.vastuFeatureItem}>
              <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
              <Text style={styles.vastuFeatureText}>Vastu Consultation</Text>
            </View>
            <View style={styles.vastuFeatureItem}>
              <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
              <Text style={styles.vastuFeatureText}>Vastu Compliant Designs</Text>
            </View>
            <View style={styles.vastuFeatureItem}>
              <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
              <Text style={styles.vastuFeatureText}>Vastu Remedies</Text>
            </View>
            <View style={styles.vastuFeatureItem}>
              <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
              <Text style={styles.vastuFeatureText}>Energy Flow Optimization</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.vastuButton}
            onPress={() => router.push('/vastu-consultation')}
          >
            <Ionicons name="calendar" size={18} color="#fff" />
            <Text style={styles.vastuButtonText}>Book Vastu Consultation</Text>
          </TouchableOpacity>
        </View>

        {/* Why Choose Us */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Why Choose Lhasa Interiors?</Text>
          <View style={styles.featuresGrid}>
            {[
              { icon: 'briefcase', title: 'Expert Designers', description: '10+ years of experience in interior design' },
              { icon: 'checkmark-circle', title: 'Quality Assured', description: 'Premium materials & trusted brands' },
              { icon: 'happy', title: '500+ Happy Clients', description: 'Across Delhi-NCR & beyond' },
              { icon: 'time', title: 'On-Time Delivery', description: 'We respect your timelines' },
              { icon: 'shield-checkmark', title: '10 Year Warranty', description: 'On all modular furniture' },
              { icon: 'wallet', title: 'Best Pricing', description: 'Transparent & competitive rates' },
            ].map((item, index) => (
              <View key={index} style={styles.featureCard}>
                <View style={styles.featureIconContainer}>
                  <Ionicons
                    name={item.icon as any}
                    size={28}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureDescription} numberOfLines={2}>
                  {item.description}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Contact CTA */}
        <View style={styles.contactSection}>
          <Text style={styles.contactTitle}>Ready to Transform Your Space?</Text>
          <Text style={styles.contactSubtitle}>
            Get in touch with our expert designers today
          </Text>
          <View style={styles.contactButtons}>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={() => router.push('/book-consultation')}
            >
              <Ionicons name="call" size={20} color="#fff" />
              <Text style={styles.contactButtonText}>Contact Us</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.whatsappButton}
              onPress={() => {
                const url = 'https://wa.me/918448333561';
                import('react-native').then(({ Linking }) => Linking.openURL(url));
              }}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#fff" />
              <Text style={styles.contactButtonText}>WhatsApp</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer Info */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Serving Delhi-NCR, Noida, Greater Noida & Gurgaon
          </Text>
          <Text style={styles.footerPhone}>Call: +91 8448333561</Text>
        </View>
      </ScrollView>

      {/* Side Drawer Menu */}
      <Modal visible={menuVisible} transparent animationType="none" onRequestClose={closeMenu}>
        <View style={styles.drawerOverlay}>
          <TouchableOpacity style={styles.drawerBackdrop} activeOpacity={1} onPress={closeMenu} />
          <Animated.View style={[styles.drawerContainer, { transform: [{ translateX: menuAnim }] }]}>
            {/* Drawer Header */}
            <View style={styles.drawerHeader}>
              <Image source={{ uri: LOGO_URL }} style={styles.drawerLogo} resizeMode="contain" />
              <View style={{ flex: 1 }}>
                <Text style={styles.drawerBrand}>Lhasa Interiors</Text>
                <Text style={styles.drawerTagline}>Creating Spaces</Text>
                {isAuthenticated && user && (
                  <Text style={styles.drawerUserName}>Hi, {user.name}</Text>
                )}
              </View>
              <TouchableOpacity onPress={closeMenu} style={styles.drawerClose}>
                <Ionicons name="close" size={24} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            {/* Menu Items */}
            <ScrollView style={styles.drawerMenu} showsVerticalScrollIndicator={false}>
              {MENU_ITEMS.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.drawerItem}
                  onPress={() => handleMenuPress(item.route)}
                >
                  <Ionicons name={item.icon as any} size={22} color={COLORS.primary} />
                  <Text style={styles.drawerItemText}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Drawer Footer */}
            <View style={styles.drawerFooter}>
              <TouchableOpacity
                style={styles.drawerWhatsapp}
                onPress={() => { closeMenu(); Linking.openURL('https://wa.me/918448333561'); }}
              >
                <Ionicons name="logo-whatsapp" size={20} color="#fff" />
                <Text style={styles.drawerWhatsappText}>Chat on WhatsApp</Text>
              </TouchableOpacity>
              <Text style={styles.drawerFooterText}>+91 8448333561</Text>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  header: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  hamburger: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerLogoSmall: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    overflow: 'hidden',
  },
  headerLogoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  logoFallbackSmall: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 45,
    height: 45,
    borderRadius: 22,
  },
  logoTextSmall: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  locationContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
  },
  locationText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },
  loginButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userNameButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    maxWidth: 70,
  },
  userNameText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  greetingSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  greetingSubtitle: {
    fontSize: 15,
    color: COLORS.textLight,
    lineHeight: 22,
    fontWeight: '500',
  },
  heroContainer: {
    height: 270,
    position: 'relative',
    marginBottom: 20,
    borderRadius: 0,
    overflow: 'visible',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  heroSlide: {
    width: SCREEN_WIDTH - 32,
    height: 240,
    position: 'relative',
    borderRadius: 20,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
 heroOverlay: {
  ...StyleSheet.absoluteFillObject,
  borderRadius: 20,
},
  heroContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    justifyContent: 'flex-end',
    height: '100%',
    paddingBottom: 28,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    letterSpacing: 0.5,
  },
  heroSubtitle: {
    fontSize: 15,
    color: '#fff',
    opacity: 0.95,
    marginBottom: 12,
    lineHeight: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  heroViewMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(201, 169, 97, 0.9)',
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  heroViewMoreText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  slideIndicators: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  slideIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  slideIndicatorActive: {
    backgroundColor: COLORS.gold,
    width: 32,
    height: 10,
    borderColor: COLORS.gold,
  },
  ctaContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
ctaButton: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: COLORS.primary,
  paddingVertical: 16,
  paddingHorizontal: 14,
  borderRadius: 14,
  elevation: 6,
  shadowColor: COLORS.primary,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.35,
  shadowRadius: 6,
},
ctaButtonText: {
  color: '#fff',
  fontSize: 15,
  fontWeight: '700',
  letterSpacing: 0.5,
  marginLeft: 8,
  textAlign: 'center',
  flexShrink: 1,
},
  ctaButtonOutline: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
 ctaButtonOutlineText: {
  color: COLORS.primary,
  fontSize: 14,
  fontWeight: '600',
  flexShrink: 1,
  textAlign: 'center',
},
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#666',
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  serviceCategoriesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  serviceCategoryCard: {
    width: '31%',
    aspectRatio: 0.85,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 4,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  serviceCategoryImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  serviceCategoryOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 12,
    paddingHorizontal: 6,
  },
  serviceCategoryTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  trendingRow: {
    flexDirection: 'row',
    gap: 12,
  },
  trendingCard: {
    width: 180,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  trendingImage: {
    width: '100%',
    height: 140,
  },
  trendingInfo: {
    padding: 12,
  },
  trendingCategory: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  trendingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  portfolioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  portfolioCard: {
    width: (SCREEN_WIDTH - 48) / 2,
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
  },
  portfolioCardLarge: {
    width: SCREEN_WIDTH - 32,
    height: 160,
  },
  portfolioImage: {
    width: '100%',
    height: '100%',
  },
  portfolioOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  portfolioTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featureCard: {
    width: (SCREEN_WIDTH - 56) / 2,
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  featureIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 6,
  },
  featureDescription: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16,
  },
  contactSection: {
    padding: 24,
    backgroundColor: '#f8f4e8',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
  },
  contactTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  contactSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  contactButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  contactButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    gap: 8,
  },
  whatsappButton: {
    flexDirection: 'row',
    backgroundColor: '#25D366',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    gap: 8,
  },
 contactButtonText: {
  color: '#fff',
  fontSize: 14,
  fontWeight: '600',
  flexShrink: 1,
  textAlign: 'center',
},
  footer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#333',
  },
  footerText: {
    fontSize: 13,
    color: '#ccc',
    marginBottom: 4,
  },
  footerPhone: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: '600',
  },
  vastuSection: {
    margin: 16,
    padding: 20,
    backgroundColor: '#F5F0FF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  vastuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  vastuTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
  },
  vastuSubtitle: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: 16,
    lineHeight: 20,
  },
  vastuFeatures: {
    gap: 10,
    marginBottom: 20,
  },
  vastuFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  vastuFeatureText: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  vastuButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
 vastuButtonText: {
  color: '#fff',
  fontSize: 15,
  fontWeight: '600',
  flexShrink: 1,
  textAlign: 'center',
},
  // Drawer styles
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  drawerContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 300,
    backgroundColor: COLORS.white,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  drawerLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  drawerBrand: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  drawerTagline: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  drawerClose: {
    marginLeft: 'auto',
    padding: 4,
  },
  drawerUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.primaryLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  drawerUserAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerUserName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  drawerUserEmail: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  drawerMenu: {
    flex: 1,
    paddingTop: 8,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 14,
  },
  drawerItemText: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
    flex: 1,
  },
  drawerFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  drawerWhatsapp: {
    flexDirection: 'row',
    backgroundColor: '#25D366',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    gap: 8,
    width: '100%',
    justifyContent: 'center',
  },
  drawerWhatsappText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  drawerFooterText: {
    fontSize: 13,
    color: COLORS.textLight,
  },
});
