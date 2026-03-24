import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';

export default function ProfileScreen() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const handleContact = (type: 'phone' | 'email' | 'whatsapp') => {
    if (type === 'phone') {
      Linking.openURL('tel:+918448333561');
    } else if (type === 'whatsapp') {
      Linking.openURL(
        'https://wa.me/918448333561?text=Hi%2C%20I%27m%20interested%20in%20your%20interior%20design%20services'
      );
    } else {
      Linking.openURL('mailto:care@lhasainteriors.com');
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return '#E91E63';
      case 'worker':
        return '#FF9800';
      default:
        return '#7B2D8E';
    }
  };

  const formatRole = (role?: string) => {
    if (!role) return 'Customer';
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.loginPrompt}>
            <View style={styles.loginIconContainer}>
              <Ionicons name="person-circle" size={80} color="#7B2D8E" />
            </View>

            <Text style={styles.loginTitle}>Welcome to Lhasa Interiors</Text>

            <Text style={styles.loginSubtitle}>
              Sign in to book consultations, view quotations and track your
              projects
            </Text>

            <TouchableOpacity
              style={styles.signInButton}
              onPress={() => router.push('/sign-in')}
            >
              <Ionicons name="log-in-outline" size={20} color="#fff" />
              <Text style={styles.signInButtonText}>Sign In / Register</Text>
            </TouchableOpacity>

            <Text style={styles.registerNote}>
              New user? You can register as a Customer or Worker
            </Text>
          </View>

          {/* About Section */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About Us</Text>

            <Text style={styles.aboutText}>
              At Lhasa Interiors, we believe that every space tells a story.
              Based in the vibrant heart of Delhi NCR, we specialize in
              transforming homes and offices in Noida, Gurgaon, and beyond into
              stunning masterpieces.
            </Text>

            <Text style={styles.motto}>
              "Transforming Spaces, Creating Memories"
            </Text>
          </View>

          {/* Contact */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Us</Text>

            <TouchableOpacity
              style={styles.contactItem}
              onPress={() => handleContact('phone')}
            >
              <Ionicons name="call" size={24} color="#7B2D8E" />
              <Text style={styles.contactText}>+91-8448333561</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.contactItem}
              onPress={() => handleContact('whatsapp')}
            >
              <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
              <Text style={styles.contactText}>WhatsApp Us</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.contactItem}
              onPress={() => handleContact('email')}
            >
              <Ionicons name="mail" size={24} color="#7B2D8E" />
              <Text style={styles.contactText}>care@lhasainteriors.com</Text>
            </TouchableOpacity>
          </View>

          {/* Address */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Visit Us</Text>

            <View style={styles.addressContainer}>
              <Ionicons name="location" size={24} color="#7B2D8E" />

              <Text style={styles.addressText}>
                T3-841, Golden I, Techzone 4{'\n'}
                Amrapali Leisure Valley{'\n'}
                Greater Noida West, Noida{'\n'}
                Uttar Pradesh 201009
              </Text>
            </View>

            <View style={styles.hoursContainer}>
              <Ionicons name="time" size={20} color="#666" />

              <View style={styles.hoursText}>
                <Text style={styles.hoursLabel}>
                  Mon - Fri: 9:00 AM - 8:00 PM
                </Text>
                <Text style={styles.hoursLabel}>
                  Saturday: 10:00 AM - 4:00 PM
                </Text>
                <Text style={styles.hoursLabel}>Sunday: Closed</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Profile Card */}

        <View style={styles.profileCard}>
          {user?.picture ? (
            <Image source={{ uri: user.picture }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="person" size={40} color="#999" />
            </View>
          )}

          <Text style={styles.userName}>{user?.name || 'Guest User'}</Text>

          <Text style={styles.userEmail}>
            {user?.email || 'Email not available'}
          </Text>

          {/* Role Badge */}

          <View
            style={[
              styles.roleBadge,
              { backgroundColor: getRoleBadgeColor(user?.role || 'customer') },
            ]}
          >
            <Ionicons
              name={
                user?.role === 'admin'
                  ? 'shield-checkmark'
                  : user?.role === 'worker'
                  ? 'construct'
                  : 'person'
              }
              size={14}
              color="#fff"
            />

            <Text style={styles.roleBadgeText}>
              {formatRole(user?.role)}
            </Text>
          </View>
        </View>

        {/* Menu */}

        <View style={styles.menuSection}>
          {user?.role === 'admin' && (
            <>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => router.push('/admin')}
              >
                <View style={styles.menuItemLeft}>
                  <Ionicons name="analytics" size={24} color="#E91E63" />
                  <Text style={styles.menuItemText}>Admin Dashboard</Text>
                </View>

                <Ionicons name="chevron-forward" size={24} color="#ccc" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => router.push('/customer-dashboard')}
              >
                <View style={styles.menuItemLeft}>
                  <Ionicons name="folder-open" size={24} color="#7B2D8E" />
                  <Text style={styles.menuItemText}>
                    All Projects & Quotations
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={24} color="#ccc" />
              </TouchableOpacity>
            </>
          )}

          {user?.role === 'worker' && (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/worker')}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name="clipboard" size={24} color="#FF9800" />
                <Text style={styles.menuItemText}>
                  My Assigned Projects
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={24} color="#ccc" />
            </TouchableOpacity>
          )}

          {user?.role === 'customer' && (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/customer-dashboard')}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name="document-text" size={24} color="#7B2D8E" />
                <Text style={styles.menuItemText}>
                  My Quotations & Projects
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={24} color="#ccc" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/book-consultation')}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="calendar" size={24} color="#7B2D8E" />
              <Text style={styles.menuItemText}>Book Consultation</Text>
            </View>

            <Ionicons name="chevron-forward" size={24} color="#ccc" />
          </TouchableOpacity>
        </View>

        {/* Logout */}

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Ionicons name="log-out" size={20} color="#F44336" />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:{flex:1,backgroundColor:'#f5f5f5'},
  header:{padding:20,backgroundColor:'#fff',borderBottomWidth:1,borderBottomColor:'#eee'},
  headerTitle:{fontSize:24,fontWeight:'bold',color:'#333'},
  content:{padding:16},

  loginPrompt:{backgroundColor:'#fff',borderRadius:12,padding:32,alignItems:'center',marginBottom:16},
  loginIconContainer:{marginBottom:16},
  loginTitle:{fontSize:20,fontWeight:'bold',color:'#333',marginBottom:8,textAlign:'center'},
  loginSubtitle:{fontSize:14,color:'#666',textAlign:'center',marginBottom:24},

  signInButton:{flexDirection:'row',backgroundColor:'#7B2D8E',paddingVertical:14,paddingHorizontal:32,borderRadius:12,alignItems:'center',gap:8,width:'100%',justifyContent:'center'},
  signInButtonText:{color:'#fff',fontSize:16,fontWeight:'600'},
  registerNote:{fontSize:13,color:'#666',marginTop:16,textAlign:'center'},

  profileCard:{backgroundColor:'#fff',borderRadius:12,padding:24,alignItems:'center',marginBottom:16},
  avatar:{width:80,height:80,borderRadius:40,marginBottom:12},
  avatarPlaceholder:{backgroundColor:'#f0f0f0',justifyContent:'center',alignItems:'center'},

  userName:{fontSize:20,fontWeight:'bold',color:'#333',marginBottom:4},
  userEmail:{fontSize:14,color:'#666',marginBottom:12},

  roleBadge:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:6,borderRadius:16,gap:6},
  roleBadgeText:{color:'#fff',fontSize:12,fontWeight:'600'},

  menuSection:{backgroundColor:'#fff',borderRadius:12,marginBottom:16,overflow:'hidden'},
  menuItem:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:16,borderBottomWidth:1,borderBottomColor:'#f0f0f0'},
  menuItemLeft:{flexDirection:'row',alignItems:'center',gap:12},
  menuItemText:{fontSize:16,color:'#333'},

  section:{backgroundColor:'#fff',borderRadius:12,padding:16,marginBottom:16},
  sectionTitle:{fontSize:18,fontWeight:'bold',color:'#333',marginBottom:12},
  aboutText:{fontSize:14,color:'#666',lineHeight:20},
  motto:{fontSize:14,fontStyle:'italic',color:'#7B2D8E',textAlign:'center',marginTop:12},

  contactItem:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12},
  contactText:{fontSize:16,color:'#333'},

  addressContainer:{flexDirection:'row',alignItems:'flex-start',gap:12},
  addressText:{fontSize:14,color:'#666',lineHeight:22,flex:1},

  hoursContainer:{flexDirection:'row',alignItems:'flex-start',gap:12,marginTop:16},
  hoursText:{flex:1},
  hoursLabel:{fontSize:14,color:'#666',marginBottom:4},

  logoutButton:{flexDirection:'row',backgroundColor:'#fff',paddingVertical:14,paddingHorizontal:24,borderRadius:8,alignItems:'center',justifyContent:'center',gap:8,borderWidth:1,borderColor:'#F44336'},
  logoutButtonText:{color:'#F44336',fontSize:16,fontWeight:'600'},
});