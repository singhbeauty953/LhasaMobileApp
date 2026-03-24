import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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

const FAQ_DATA = [
  {
    category: 'General',
    questions: [
      {
        q: 'What services does Lhasa Interiors offer?',
        a: 'We offer complete interior design solutions including residential interiors, commercial interiors, kitchen design, bedroom design, living room design, office interiors, villa interiors, Vastu consultation, renovation & remodeling, and much more.',
      },
      {
        q: 'Which areas do you serve?',
        a: 'We primarily serve Delhi-NCR including Noida, Greater Noida, Greater Noida West, Gurgaon, Ghaziabad, and surrounding areas.',
      },
      {
        q: 'How can I book a consultation?',
        a: 'You can book a free consultation through our app by clicking "Book Free Consultation", calling us at +91 8448333561, or visiting our experience center in Greater Noida West.',
      },
    ],
  },
  {
    category: 'Pricing & Quotation',
    questions: [
      {
        q: 'How much does interior design cost?',
        a: 'Interior design costs vary based on the scope, materials, and design complexity. We offer packages starting from budget-friendly options. Use our Quotation Calculator in the app for an instant estimate.',
      },
      {
        q: 'Is the consultation really free?',
        a: 'Yes! Your first consultation is completely free. Our designers will visit your space, understand your requirements, and provide initial design ideas at no cost.',
      },
    ],
  },
  {
    category: 'Design & Execution',
    questions: [
      {
        q: 'How long does an interior project take?',
        a: 'Timelines vary by project size. A single room can take 1 week, while a full home interior typically takes 4-6 weeks from design approval to handover.',
      },
      {
        q: 'Do you provide 3D designs before execution?',
        a: 'Yes, we provide detailed 3D visualizations of your space so you can see exactly how your interiors will look before we begin work.',
      },
      {
        q: 'Can I customize the designs?',
        a: 'Absolutely! Every design is customized to your taste, lifestyle, and budget. We work closely with you through multiple revision rounds until you are satisfied.',
      },
      {
        q: 'Do you handle civil work and renovations?',
        a: 'Yes, we handle end-to-end solutions including civil work, false ceiling, electrical, plumbing, painting, and all interior work.',
      },
    ],
  },
  {
    category: 'Vastu',
    questions: [
      {
        q: 'Do you offer Vastu-compliant designs?',
        a: 'Yes, Vastu consultation is one of our key services. Our certified Vastu experts ensure your space is designed according to Vastu Shastra principles.',
      },
      {
        q: 'Can existing interiors be made Vastu compliant?',
        a: 'Yes, we offer Vastu remedies and adjustments for existing spaces without major structural changes.',
      },
    ],
  },
  {
    category: 'Warranty & Support',
    questions: [
      {
        q: 'Do you provide warranty on your work?',
        a: 'Yes, we provide up to 1 year warranty on our modular furniture and fittings and after that it is chargeable. Specific warranty terms vary by product category.',
      },
      {
        q: 'What after-sales support do you provide?',
        a: 'We provide dedicated after-sales support for any maintenance or issues. You can reach us anytime through the app, phone, or WhatsApp.',
      },
    ],
  },
];

export default function FAQScreen() {
  const router = useRouter();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const toggleItem = (key: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>FAQs</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Ionicons name="help-circle" size={40} color={COLORS.primary} />
          <Text style={styles.introTitle}>Frequently Asked Questions</Text>
          <Text style={styles.introSubtitle}>Find answers to common questions about our services</Text>
        </View>

        {FAQ_DATA.map((category) => (
          <View key={category.category} style={styles.categorySection}>
            <Text style={styles.categoryTitle}>{category.category}</Text>
            {category.questions.map((item, idx) => {
              const key = `${category.category}-${idx}`;
              const isExpanded = expandedItems.has(key);
              return (
                <TouchableOpacity
                  key={key}
                  style={styles.faqCard}
                  onPress={() => toggleItem(key)}
                  activeOpacity={0.7}
                >
                  <View style={styles.faqQuestion}>
                    <Text style={styles.faqQuestionText}>{item.q}</Text>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={COLORS.primary}
                    />
                  </View>
                  {isExpanded && (
                    <Text style={styles.faqAnswer}>{item.a}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        {/* Still have questions */}
        <View style={styles.ctaSection}>
          <Text style={styles.ctaTitle}>Still have questions?</Text>
          <Text style={styles.ctaSubtitle}>Our team is happy to help you</Text>
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => router.push('/book-consultation')}
          >
            <Ionicons name="chatbubbles" size={18} color="#fff" />
            <Text style={styles.ctaButtonText}>Contact Us</Text>
          </TouchableOpacity>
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
  intro: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    backgroundColor: COLORS.background,
  },
  introTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginTop: 12 },
  introSubtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 6, textAlign: 'center' },
  categorySection: { paddingHorizontal: 16, marginTop: 20 },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  faqCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestionText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
    marginRight: 12,
  },
  faqAnswer: {
    fontSize: 14,
    color: COLORS.textLight,
    lineHeight: 22,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  ctaSection: {
    margin: 16,
    padding: 24,
    backgroundColor: '#F5F0FF',
    borderRadius: 16,
    alignItems: 'center',
  },
  ctaTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  ctaSubtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 4, marginBottom: 16 },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    gap: 8,
  },
  ctaButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
