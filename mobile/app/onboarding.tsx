import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Platform, StatusBar, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuthStore, type Gender } from '../stores/authStore';
import Toast from 'react-native-toast-message';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

// Estilos disponibles con descripciones y emojis
const STYLE_OPTIONS = [
  { id: 'CLASSIC', label: 'Clásico', desc: 'Atemporal y elegante', icon: 'diamond-outline' as const },
  { id: 'CASUAL', label: 'Casual', desc: 'Cómodo y relajado', icon: 'cafe-outline' as const },
  { id: 'STREETWEAR', label: 'Street', desc: 'Urbano y atrevido', icon: 'flash-outline' as const },
  { id: 'FORMAL', label: 'Formal', desc: 'Profesional y pulido', icon: 'briefcase-outline' as const },
  { id: 'SPORTY', label: 'Deportivo', desc: 'Activo y dinámico', icon: 'barbell-outline' as const },
  { id: 'BOHEMIAN', label: 'Bohemio', desc: 'Libre y creativo', icon: 'leaf-outline' as const },
  { id: 'MINIMALIST', label: 'Minimalista', desc: 'Simple y sofisticado', icon: 'remove-circle-outline' as const },
  { id: 'TRENDY', label: 'Trendy', desc: 'A la moda siempre', icon: 'star-outline' as const },
  { id: 'ANDROGYNOUS', label: 'Andrógino', desc: 'Mezcla lo masculino y femenino', icon: 'swap-horizontal-outline' as const },
  { id: 'FEMININE_EDGE', label: 'Femenino Bold', desc: 'Femenino con actitud y fuerza', icon: 'rose-outline' as const },
  { id: 'MASCULINE_SOFT', label: 'Masculino Suave', desc: 'Masculino con toques delicados', icon: 'color-filter-outline' as const },
  { id: 'GENDER_FREE', label: 'Sin género', desc: 'Fluido, sin reglas de moda', icon: 'infinite-outline' as const },
];

const GENDER_OPTIONS: { id: Gender; label: string; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
  { id: 'MALE', label: 'Hombre', icon: 'man-outline', desc: 'Estilismo masculino' },
  { id: 'FEMALE', label: 'Mujer', icon: 'woman-outline', desc: 'Estilismo femenino' },
  { id: 'NON_BINARY', label: 'No binario', icon: 'person-outline', desc: 'Estilismo sin género' },
  { id: 'PREFER_NOT', label: 'Prefiero no decir', icon: 'ellipsis-horizontal-outline', desc: 'Todos los estilos' },
];

const AGE_RANGES = [
  { label: '13–17', min: 15, desc: 'Gen Z' },
  { label: '18–25', min: 21, desc: 'Joven adulto' },
  { label: '26–35', min: 30, desc: 'Adulto joven' },
  { label: '36–45', min: 40, desc: 'Adulto' },
  { label: '46–60', min: 53, desc: 'Maduro' },
  { label: '60+', min: 65, desc: 'Senior' },
];

const STEP_COUNT = 3;

function StepIndicator({ current }: { current: number }) {
  return (
    <View style={styles.stepRow}>
      {Array.from({ length: STEP_COUNT }).map((_, i) => {
        const active = i <= current;
        return (
          <View key={i} style={[styles.stepDot, active && styles.stepDotActive, i === current && styles.stepDotCurrent]} />
        );
      })}
    </View>
  );
}

export default function OnboardingScreen() {
  const { saveOnboarding } = useAuthStore();
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<Gender | null>(null);
  const [ageRange, setAgeRange] = useState<typeof AGE_RANGES[0] | null>(null);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const progressAnim = useRef(new Animated.Value((1 / STEP_COUNT) * 100)).current;

  useEffect(() => {
    Animated.spring(progressAnim, {
      toValue: ((step + 1) / STEP_COUNT) * 100,
      tension: 60,
      friction: 10,
      useNativeDriver: false,
    }).start();
  }, [step]);

  const toggleStyle = (id: string) => {
    setSelectedStyles(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const canAdvance = () => {
    if (step === 0) return gender !== null;
    if (step === 1) return ageRange !== null;
    if (step === 2) return selectedStyles.length >= 1;
    return false;
  };

  const handleNext = async () => {
    if (step < STEP_COUNT - 1) {
      setStep(s => s + 1);
      return;
    }
    // Guardar y continuar
    if (!gender || !ageRange) return;
    setSaving(true);
    try {
      await saveOnboarding(gender, ageRange.min, selectedStyles);
      router.replace('/(tabs)/closet');
    } catch {
      Toast.show({ type: 'error', text1: 'Error al guardar perfil' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header con gradiente */}
      <LinearGradient colors={['#0F172A', '#1E1B4B']} style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            onPress={() => step > 0 ? setStep(s => s - 1) : router.back()}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitles}>
            <Text style={styles.headerTitle}>Personaliza tu estilo</Text>
            <Text style={styles.headerSub}>Cuéntanos sobre ti para vestirte mejor</Text>
          </View>
          {/* Paso 0: opción de saltar si el usuario ya lo hizo antes */}
          <TouchableOpacity
            onPress={() => router.replace('/(tabs)/closet')}
            style={styles.skipBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.skipText}>Omitir</Text>
          </TouchableOpacity>
        </View>

        {/* Progress bar */}
        <View style={styles.progressBar}>
          <Animated.View style={[styles.progressFill, { width: progressAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} />
        </View>
        <StepIndicator current={step} />
      </LinearGradient>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* PASO 0 — Género */}
        {step === 0 && (
          <View>
            <Text style={styles.stepTitle}>¿Cómo te identificas?</Text>
            <Text style={styles.stepSub}>Usaremos esto para recomendarte looks que te sienten bien.</Text>
            <View style={styles.genderList}>
              {GENDER_OPTIONS.map((opt) => {
                const active = gender === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.genderRow, active && styles.genderRowActive]}
                    onPress={() => setGender(opt.id)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.genderIconCircle, active && styles.genderIconCircleActive]}>
                      <Ionicons name={opt.icon} size={26} color={active ? '#fff' : COLORS.primary} />
                    </View>
                    <View style={styles.genderRowText}>
                      <Text style={[styles.genderRowLabel, active && styles.genderRowLabelActive]}>
                        {opt.label}
                      </Text>
                      <Text style={[styles.genderRowDesc, active && styles.genderRowDescActive]}>
                        {opt.desc}
                      </Text>
                    </View>
                    <View style={[styles.genderRadio, active && styles.genderRadioActive]}>
                      {active && <View style={styles.genderRadioInner} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* PASO 1 — Edad */}
        {step === 1 && (
          <View>
            <Text style={styles.stepTitle}>¿Cuántos años tienes?</Text>
            <Text style={styles.stepSub}>Adaptamos los looks a tu etapa de vida y tendencias.</Text>
            <View style={styles.ageGrid}>
              {AGE_RANGES.map((range, i) => {
                const active = ageRange?.label === range.label;
                return (
                  <View key={range.label}>
                    <TouchableOpacity
                      style={[styles.ageCard, active && styles.ageCardActive]}
                      onPress={() => setAgeRange(range)}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.ageLabel, active && styles.ageLabelActive]}>{range.label}</Text>
                      <Text style={[styles.ageDesc, active && styles.ageDescActive]}>{range.desc}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* PASO 2 — Estilo */}
        {step === 2 && (
          <View>
            <Text style={styles.stepTitle}>¿Cuál es tu estilo?</Text>
            <Text style={styles.stepSub}>Elige uno o varios. Así crearemos looks que realmente se parezcan a ti.</Text>
            <View style={styles.styleGrid}>
              {STYLE_OPTIONS.map((opt, i) => {
                const active = selectedStyles.includes(opt.id);
                return (
                  <View key={opt.id} style={styles.styleCardWrap}>
                    <TouchableOpacity
                      style={[styles.styleCard, active && styles.styleCardActive]}
                      onPress={() => toggleStyle(opt.id)}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.styleIconWrap, active && styles.styleIconWrapActive]}>
                        <Ionicons name={opt.icon} size={22} color={active ? '#fff' : COLORS.primary} />
                      </View>
                      <Text style={[styles.styleLabel, active && styles.styleLabelActive]}>{opt.label}</Text>
                      <Text style={[styles.styleDesc, active && styles.styleDescActive]}>{opt.desc}</Text>
                      {active && (
                        <View style={styles.checkBadge}>
                          <Ionicons name="checkmark" size={11} color="#fff" />
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
            {selectedStyles.length > 0 && (
              <View style={styles.selectedCount}>
                <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                <Text style={styles.selectedCountText}>{selectedStyles.length} estilo{selectedStyles.length > 1 ? 's' : ''} seleccionado{selectedStyles.length > 1 ? 's' : ''}</Text>
              </View>
            )}
          </View>
        )}

      </ScrollView>

      {/* Footer con botón */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.nextBtnWrap, !canAdvance() && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={!canAdvance() || saving}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={canAdvance() ? [COLORS.primary, COLORS.accent] : ['#CBD5E1', '#CBD5E1']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.nextBtn}
          >
            {saving ? (
              <Text style={styles.nextBtnText}>Guardando...</Text>
            ) : step === STEP_COUNT - 1 ? (
              <View style={styles.nextBtnRow}>
                <Text style={styles.nextBtnText}>¡Empecemos!</Text>
                <Ionicons name="checkmark" size={20} color="#fff" />
              </View>
            ) : (
              <View style={styles.nextBtnRow}>
                <Text style={styles.nextBtnText}>Siguiente</Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: SPACING.xl,
    paddingHorizontal: SPACING.xl,
  },
  headerTopRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    marginBottom: SPACING.xl, gap: SPACING.md,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center', alignItems: 'center',
    marginTop: 2,
  },
  headerTitles: { flex: 1 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff', letterSpacing: -0.3, marginBottom: 2 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.55)' },
  skipBtn: {
    paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs,
    backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: RADIUS.full,
    marginTop: 4,
  },
  skipText: { fontSize: 13, color: 'rgba(255,255,255,0.65)', fontWeight: '600' },

  progressBar: { height: 4, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 2, overflow: 'hidden', marginBottom: SPACING.sm },
  progressFill: { height: '100%', backgroundColor: COLORS.primaryLight, borderRadius: 2 },

  stepRow: { flexDirection: 'row', gap: 6 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' },
  stepDotActive: { backgroundColor: 'rgba(255,255,255,0.6)' },
  stepDotCurrent: { width: 20, backgroundColor: '#fff' },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.xl, paddingBottom: 120 },

  stepTitle: { ...TYPOGRAPHY.h3, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  stepSub: { ...TYPOGRAPHY.body, color: COLORS.textSecondary, marginBottom: SPACING.xl },

  // Género — lista horizontal con radio
  genderList: { gap: SPACING.md },
  genderRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.lg,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    padding: SPACING.lg, borderWidth: 2, borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  genderRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    ...SHADOWS.md,
  },
  genderIconCircle: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center', alignItems: 'center',
  },
  genderIconCircleActive: {
    backgroundColor: COLORS.primary,
  },
  genderRowText: { flex: 1 },
  genderRowLabel: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 2 },
  genderRowLabelActive: { color: COLORS.primary },
  genderRowDesc: { fontSize: 13, color: COLORS.textMuted },
  genderRowDescActive: { color: COLORS.primaryLight },
  genderRadio: {
    width: 24, height: 24, borderRadius: 12,
    borderWidth: 2, borderColor: COLORS.border,
    justifyContent: 'center', alignItems: 'center',
  },
  genderRadioActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  genderRadioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' },

  // Edad
  ageGrid: { gap: SPACING.sm },
  ageCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    padding: SPACING.lg, borderWidth: 2, borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  ageCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  ageLabel: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  ageLabelActive: { color: COLORS.primary },
  ageDesc: { fontSize: 13, color: COLORS.textMuted, fontWeight: '500' },
  ageDescActive: { color: COLORS.primaryLight },

  // Estilos
  styleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  styleCardWrap: { width: '47.5%' },
  styleCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    padding: SPACING.md, alignItems: 'center', borderWidth: 2,
    borderColor: COLORS.border, ...SHADOWS.sm,
  },
  styleCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  styleIconWrap: { width: 48, height: 48, borderRadius: RADIUS.md, backgroundColor: COLORS.primarySoft, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  styleIconWrapActive: { backgroundColor: COLORS.primary },
  styleLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 2 },
  styleLabelActive: { color: COLORS.primary },
  styleDesc: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
  styleDescActive: { color: COLORS.primaryLight },

  checkBadge: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  selectedCount: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.lg, backgroundColor: COLORS.successSoft, padding: SPACING.md, borderRadius: RADIUS.md },
  selectedCountText: { fontSize: 13, color: COLORS.success, fontWeight: '600' },

  // Footer
  footer: { padding: SPACING.xl, paddingBottom: Platform.OS === 'ios' ? 34 : SPACING.xl, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  nextBtnWrap: { borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.colored },
  nextBtnDisabled: { shadowOpacity: 0 },
  nextBtn: { padding: 16, alignItems: 'center' },
  nextBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
