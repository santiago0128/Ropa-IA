import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Image, TextInput, Platform, StatusBar, Animated, Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { QUERY_KEYS } from '../../constants/api';
import { useAuthStore } from '../../stores/authStore';
import Toast from 'react-native-toast-message';
import { router } from 'expo-router';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';

const OCCASIONS = [
  { label: 'Reunión', icon: 'briefcase-outline' as const },
  { label: 'Trabajo', icon: 'laptop-outline' as const },
  { label: 'Amigos', icon: 'people-outline' as const },
  { label: 'Cita', icon: 'heart-outline' as const },
  { label: 'Deporte', icon: 'barbell-outline' as const },
  { label: 'Playa', icon: 'sunny-outline' as const },
  { label: 'Fiesta', icon: 'musical-notes-outline' as const },
  { label: 'Casual', icon: 'cafe-outline' as const },
];

const SEASONS = [
  { value: 'SPRING', label: 'Primavera', icon: 'flower-outline' as const, color: '#10B981' },
  { value: 'SUMMER', label: 'Verano', icon: 'sunny-outline' as const, color: '#F59E0B' },
  { value: 'AUTUMN', label: 'Otoño', icon: 'leaf-outline' as const, color: '#EF4444' },
  { value: 'WINTER', label: 'Invierno', icon: 'snow-outline' as const, color: '#3B82F6' },
];

const VIBES: Record<string, { label: string; icon: string; color: string }[]> = {
  'Reunión': [
    { label: 'Formal y serio', icon: '👔', color: '#1E40AF' },
    { label: 'Profesional moderno', icon: '💼', color: '#6D28D9' },
    { label: 'Elegante pero cómodo', icon: '✨', color: '#0E7490' },
    { label: 'Creativo y diferente', icon: '🎨', color: '#B45309' },
  ],
  'Trabajo': [
    { label: 'Cómodo y casual', icon: '😌', color: '#059669' },
    { label: 'Formal de oficina', icon: '🏢', color: '#1E40AF' },
    { label: 'Smart casual', icon: '👕', color: '#6D28D9' },
    { label: 'Bien vestido sin esfuerzo', icon: '🌟', color: '#B45309' },
  ],
  'Amigos': [
    { label: 'Relajado y cómodo', icon: '😎', color: '#059669' },
    { label: 'Trendy y moderno', icon: '🔥', color: '#DC2626' },
    { label: 'Casual chic', icon: '💫', color: '#7C3AED' },
    { label: 'Deportivo urbano', icon: '👟', color: '#0E7490' },
  ],
  'Cita': [
    { label: 'Romántico y elegante', icon: '❤️', color: '#BE185D' },
    { label: 'Sofisticado y seductor', icon: '🌹', color: '#9F1239' },
    { label: 'Casual pero atractivo', icon: '💝', color: '#7C3AED' },
    { label: 'Fresco y natural', icon: '🌿', color: '#059669' },
  ],
  'Deporte': [
    { label: 'Rendimiento máximo', icon: '⚡', color: '#D97706' },
    { label: 'Cómodo y funcional', icon: '🏃', color: '#059669' },
    { label: 'Urbano deportivo', icon: '🏙️', color: '#2563EB' },
    { label: 'Ligero y fresco', icon: '💨', color: '#0E7490' },
  ],
  'Playa': [
    { label: 'Playero relajado', icon: '🏖️', color: '#D97706' },
    { label: 'Fresco y colorido', icon: '🌈', color: '#DC2626' },
    { label: 'Minimalista y limpio', icon: '🤍', color: '#475569' },
    { label: 'Estilo resort', icon: '🌴', color: '#059669' },
  ],
  'Fiesta': [
    { label: 'Elegante y llamativo', icon: '🥂', color: '#9F1239' },
    { label: 'Trendy y audaz', icon: '💃', color: '#7C3AED' },
    { label: 'Casual festivo', icon: '🎉', color: '#D97706' },
    { label: 'Oscuro y misterioso', icon: '🖤', color: '#1F2937' },
  ],
  'Casual': [
    { label: 'Básico y cómodo', icon: '😊', color: '#475569' },
    { label: 'Minimalista', icon: '⬜', color: '#334155' },
    { label: 'Colorido y alegre', icon: '🌈', color: '#DC2626' },
    { label: 'Streetwear moderno', icon: '🧢', color: '#1E40AF' },
  ],
};

const SCORE_COLORS = ['', '', '#EF4444', '#F59E0B', '#3B82F6', '#10B981'];
const SCORE_LABELS = ['', '', 'Básico', 'Bueno', 'Muy bueno', 'Ideal'];
const RANK_MEDALS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

interface ClothingItem {
  id: string;
  name: string;
  imageUrl?: string;
  color: string;
  category: string;
}

interface OutfitResult {
  outfit_name: string;
  score: number;
  rank_reason: string;
  occasion: string;
  season: string;
  style_explanation: string;
  styling_tips: string[];
  color_harmony: string;
  selected_item_ids: string[];
  selectedItems: ClothingItem[];
}

function CalendarModal({ outfit, visible, onClose, onConfirm }: {
  outfit: OutfitResult | null;
  visible: boolean;
  onClose: () => void;
  onConfirm: (date: string) => void;
}) {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.sheet}>
          <View style={modalStyles.handle} />
          <Text style={modalStyles.title}>¿Cuándo usarás este outfit?</Text>
          <Text style={modalStyles.subtitle}>{outfit?.outfit_name}</Text>

          <View style={modalStyles.dateRow}>
            <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
            <TextInput
              style={modalStyles.dateInput}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View style={modalStyles.btnRow}>
            <TouchableOpacity style={modalStyles.cancelBtn} onPress={onClose}>
              <Text style={modalStyles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={modalStyles.confirmBtn} onPress={() => onConfirm(date)}>
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={modalStyles.confirmGradient}>
                <Ionicons name="calendar" size={16} color="#fff" />
                <Text style={modalStyles.confirmText}>Agregar al calendario</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function OutfitCard({ outfit, rank, onSave, onAddCalendar, saving, saved, calendarAdded }: {
  outfit: OutfitResult;
  rank: number;
  onSave: () => void;
  onAddCalendar: () => void;
  saving: boolean;
  saved: boolean;
  calendarAdded: boolean;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const scoreColor = SCORE_COLORS[outfit.score] || COLORS.primary;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: rank * 120, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 9, delay: rank * 120, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[styles.outfitCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }, rank === 0 && styles.outfitCardTop]}>
      {/* Rank header */}
      <LinearGradient
        colors={rank === 0 ? [COLORS.primary + '25', COLORS.accent + '18'] : [COLORS.border + '40', 'transparent']}
        style={styles.outfitCardHeader}
      >
        <View style={styles.rankRow}>
          <Text style={styles.rankMedal}>{RANK_MEDALS[rank]}</Text>
          <View style={styles.rankInfo}>
            <View style={styles.rankTopRow}>
              <Text style={styles.outfitName}>{outfit.outfit_name}</Text>
              <View style={[styles.scoreBadge, { backgroundColor: scoreColor + '22', borderColor: scoreColor }]}>
                <Text style={[styles.scoreText, { color: scoreColor }]}>{outfit.score}/5</Text>
                <Text style={[styles.scoreLabel, { color: scoreColor }]}>{SCORE_LABELS[outfit.score]}</Text>
              </View>
            </View>
            {outfit.rank_reason ? (
              <Text style={styles.rankReason}>✦ {outfit.rank_reason}</Text>
            ) : null}
          </View>
        </View>
      </LinearGradient>

      {/* Prendas */}
      <View style={styles.outfitSection}>
        <Text style={styles.sectionLabel}>Prendas del outfit</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {outfit.selectedItems.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              {item.imageUrl ? (
                <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
              ) : (
                <View style={[styles.itemImage, styles.itemImagePlaceholder]}>
                  <Ionicons name="shirt-outline" size={22} color={COLORS.primary} />
                </View>
              )}
              <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
              <View style={[styles.itemColorDot, { backgroundColor: item.color }]} />
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Por qué funciona */}
      <View style={[styles.infoBox, { backgroundColor: COLORS.successSoft }]}>
        <View style={styles.infoBoxHeader}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
          <Text style={[styles.infoBoxTitle, { color: COLORS.success }]}>¿Por qué funciona?</Text>
        </View>
        <Text style={styles.infoBoxText}>{outfit.style_explanation}</Text>
      </View>

      {outfit.color_harmony ? (
        <View style={[styles.infoBox, { backgroundColor: COLORS.warningSoft }]}>
          <View style={styles.infoBoxHeader}>
            <Ionicons name="color-palette" size={16} color={COLORS.warning} />
            <Text style={[styles.infoBoxTitle, { color: COLORS.warning }]}>Armonía de colores</Text>
          </View>
          <Text style={styles.infoBoxText}>{outfit.color_harmony}</Text>
        </View>
      ) : null}

      {outfit.styling_tips?.length > 0 && (
        <View style={[styles.infoBox, { backgroundColor: COLORS.primarySoft }]}>
          <View style={styles.infoBoxHeader}>
            <Ionicons name="bulb" size={16} color={COLORS.primary} />
            <Text style={[styles.infoBoxTitle, { color: COLORS.primary }]}>Consejos de estilo</Text>
          </View>
          {outfit.styling_tips.map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <View style={styles.tipDot} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Acciones */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnSecondary, calendarAdded && styles.actionBtnDone]}
          onPress={onAddCalendar}
          disabled={calendarAdded}
          activeOpacity={0.85}
        >
          <Ionicons name={calendarAdded ? 'checkmark-circle' : 'calendar-outline'} size={17} color={calendarAdded ? COLORS.success : COLORS.primary} />
          <Text style={[styles.actionBtnText, { color: calendarAdded ? COLORS.success : COLORS.primary }]}>
            {calendarAdded ? 'En calendario' : 'Usar hoy'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnPrimary, saved && styles.actionBtnDone]}
          onPress={onSave}
          disabled={saving || saved}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name={saved ? 'checkmark-circle' : 'bookmark-outline'} size={17} color="#fff" />
              <Text style={[styles.actionBtnText, { color: '#fff' }]}>{saved ? 'Guardado' : 'Guardar'}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

export default function GenerateScreen() {
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const [occasion, setOccasion] = useState('');
  const [vibe, setVibe] = useState('');
  const [season, setSeason] = useState('');
  const [preferences, setPreferences] = useState('');
  const [outfits, setOutfits] = useState<OutfitResult[]>([]);
  const [savedOutfits, setSavedOutfits] = useState<Set<number>>(new Set());
  const [calendarOutfits, setCalendarOutfits] = useState<Set<number>>(new Set());
  const [calendarModal, setCalendarModal] = useState<{ outfit: OutfitResult; index: number } | null>(null);

  const generateMutation = useMutation({
    mutationFn: async () => {
      const profileContext = user ? { gender: user.gender, age: user.age, stylePreferences: user.stylePreferences } : {};
      const { data } = await api.post('/outfits/generate', {
        occasion: occasion || undefined,
        vibe: vibe || undefined,
        season: season || undefined,
        preferences: preferences || undefined,
        ...profileContext,
      });
      return data;
    },
    onSuccess: (data) => {
      setOutfits(data.outfits || []);
      setSavedOutfits(new Set());
      setCalendarOutfits(new Set());
      if (data.creditsRemaining !== null && user) {
        updateUser({ creditsRemaining: data.creditsRemaining });
      }
    },
    onError: (err: any) => {
      const code = err.response?.data?.code;
      const msg = err.response?.data?.error || 'Error al generar looks';
      if (code === 'NO_CREDITS') {
        Toast.show({ type: 'error', text1: 'Sin consultas disponibles', text2: 'Toca aquí para comprar más', onPress: () => router.push('/planes'), visibilityTime: 5000 });
      } else {
        Toast.show({ type: 'error', text1: msg });
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async ({ outfit }: { outfit: OutfitResult }) => {
      const { data } = await api.post('/outfits', {
        name: outfit.outfit_name,
        occasion: outfit.occasion,
        season: outfit.season,
        clothingItemIds: outfit.selectedItems.map(i => i.id),
        aiGenerated: true,
        aiResponse: outfit.style_explanation,
      });
      return data;
    },
    onError: () => Toast.show({ type: 'error', text1: 'Error al guardar outfit' }),
  });

  const calendarMutation = useMutation({
    mutationFn: async ({ outfitId, wornDate }: { outfitId: string; wornDate: string }) => {
      const { data } = await api.post('/outfits/calendar', { outfitId, wornDate });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CALENDAR });
      Toast.show({ type: 'success', text1: '¡Agregado al calendario!', text2: 'Tu look del día quedó registrado' });
    },
    onError: () => Toast.show({ type: 'error', text1: 'Error al agregar al calendario' }),
  });

  const handleSave = async (outfit: OutfitResult, index: number) => {
    try {
      await saveMutation.mutateAsync({ outfit });
      setSavedOutfits(prev => new Set([...prev, index]));
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.OUTFITS });
      Toast.show({ type: 'success', text1: '¡Outfit guardado!', text2: 'Puedes verlo en la pestaña Outfits' });
    } catch {}
  };

  const handleCalendarConfirm = async (date: string) => {
    if (!calendarModal) return;
    const { outfit, index } = calendarModal;

    // Si el outfit no está guardado aún, guardarlo primero
    let outfitId: string | null = null;
    try {
      const saved = await saveMutation.mutateAsync({ outfit });
      outfitId = saved.id;
      setSavedOutfits(prev => new Set([...prev, index]));
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.OUTFITS });
    } catch { return; }

    if (!outfitId) return;
    await calendarMutation.mutateAsync({ outfitId, wornDate: date });
    setCalendarOutfits(prev => new Set([...prev, index]));
    setCalendarModal(null);
  };

  const credits = user?.subscriptionTier === 'PREMIUM' ? '∞' : user?.creditsRemaining ?? 0;
  const isPremium = user?.subscriptionTier === 'PREMIUM';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <LinearGradient colors={['#0F172A', '#1E1B4B']} style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>Tu Look</Text>
            <Text style={styles.subtitle}>5 outfits rankeados para ti</Text>
          </View>
          <View style={[styles.creditsChip, isPremium && styles.creditsChipPremium]}>
            <Ionicons name={isPremium ? 'diamond' : 'flash'} size={14} color={isPremium ? '#F59E0B' : COLORS.primaryLight} />
            <Text style={[styles.creditsText, isPremium && styles.creditsTextPremium]}>{credits}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Ocasión */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ocasión</Text>
          <View style={styles.occasionsGrid}>
            {OCCASIONS.map(({ label, icon }) => {
              const active = occasion === label;
              return (
                <TouchableOpacity
                  key={label}
                  style={[styles.occasionCard, active && styles.occasionCardActive]}
                  onPress={() => { setOccasion(active ? '' : label); setVibe(''); }}
                  activeOpacity={0.75}
                >
                  {active ? (
                    <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.occasionIconWrap}>
                      <Ionicons name={icon} size={20} color="#fff" />
                    </LinearGradient>
                  ) : (
                    <View style={styles.occasionIconWrapInactive}>
                      <Ionicons name={icon} size={20} color={COLORS.textSecondary} />
                    </View>
                  )}
                  <Text style={[styles.occasionLabel, active && styles.occasionLabelActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Vibe */}
        {occasion !== '' && VIBES[occasion] && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>¿Cómo quieres sentirte?</Text>
            <Text style={styles.sectionSubtitle}>Elige el estilo para tu {occasion.toLowerCase()}</Text>
            <View style={styles.vibesGrid}>
              {VIBES[occasion].map(({ label, icon, color }) => {
                const active = vibe === label;
                return (
                  <TouchableOpacity
                    key={label}
                    style={[styles.vibeCard, active && { borderColor: color, backgroundColor: color + '18' }]}
                    onPress={() => setVibe(active ? '' : label)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.vibeIcon}>{icon}</Text>
                    <Text style={[styles.vibeLabel, active && { color, fontWeight: '700' }]}>{label}</Text>
                    {active && (
                      <View style={[styles.vibeCheck, { backgroundColor: color }]}>
                        <Ionicons name="checkmark" size={10} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Temporada */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Temporada</Text>
          <View style={styles.seasonsRow}>
            {SEASONS.map(({ value, label, icon, color }) => {
              const active = season === value;
              return (
                <TouchableOpacity
                  key={value}
                  style={[styles.seasonChip, active && [styles.seasonChipActive, { backgroundColor: color, borderColor: color }]]}
                  onPress={() => setSeason(active ? '' : value)}
                >
                  <Ionicons name={icon} size={16} color={active ? '#fff' : color} />
                  <Text style={[styles.seasonLabel, active && styles.seasonLabelActive, !active && { color }]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Preferencias */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferencias (opcional)</Text>
          <View style={styles.prefsInputWrap}>
            <Ionicons name="chatbubble-outline" size={16} color={COLORS.textMuted} style={{ marginRight: 8, marginTop: 2 }} />
            <TextInput
              style={styles.prefsInput}
              value={preferences}
              onChangeText={setPreferences}
              placeholder="Ej: quiero algo elegante, sin colores llamativos..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={3}
            />
          </View>
        </View>

        {/* Botón generar */}
        <TouchableOpacity
          style={[styles.generateBtnWrap, generateMutation.isPending && styles.generateBtnDisabled]}
          onPress={() => generateMutation.mutate()}
          disabled={generateMutation.isPending}
          activeOpacity={0.85}
        >
          <LinearGradient colors={[COLORS.primary, COLORS.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.generateBtn}>
            {generateMutation.isPending ? (
              <View style={styles.generateBtnRow}>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={styles.generateBtnText}>Creando tus 5 looks...</Text>
              </View>
            ) : (
              <View style={styles.generateBtnRow}>
                <Ionicons name="color-wand" size={22} color="#fff" />
                <Text style={styles.generateBtnText}>Generar mis 5 looks</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Resultados rankeados */}
        {outfits.length > 0 && (
          <View style={styles.resultsHeader}>
            <Ionicons name="trophy" size={18} color="#F59E0B" />
            <Text style={styles.resultsTitle}>Tus 5 looks rankeados</Text>
          </View>
        )}

        {outfits.map((outfit, i) => (
          <OutfitCard
            key={i}
            outfit={outfit}
            rank={i}
            onSave={() => handleSave(outfit, i)}
            onAddCalendar={() => setCalendarModal({ outfit, index: i })}
            saving={saveMutation.isPending}
            saved={savedOutfits.has(i)}
            calendarAdded={calendarOutfits.has(i)}
          />
        ))}

      </ScrollView>

      <CalendarModal
        outfit={calendarModal?.outfit ?? null}
        visible={calendarModal !== null}
        onClose={() => setCalendarModal(null)}
        onConfirm={handleCalendarConfirm}
      />
    </View>
  );
}

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.xl, paddingBottom: 40 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: SPACING.lg },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 4 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: SPACING.xl },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.bg, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: SPACING.md, marginBottom: SPACING.xl },
  dateInput: { flex: 1, height: 50, fontSize: 16, color: COLORS.textPrimary },
  btnRow: { flexDirection: 'row', gap: SPACING.sm },
  cancelBtn: { flex: 1, height: 50, justifyContent: 'center', alignItems: 'center', borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.border },
  cancelText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  confirmBtn: { flex: 2, borderRadius: RADIUS.md, overflow: 'hidden' },
  confirmGradient: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  confirmText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: { paddingTop: Platform.OS === 'ios' ? 56 : 40, paddingBottom: SPACING.lg, paddingHorizontal: SPACING.xl },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  creditsChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full },
  creditsChipPremium: { backgroundColor: 'rgba(245,158,11,0.2)' },
  creditsText: { color: COLORS.primaryLight, fontWeight: '700', fontSize: 14 },
  creditsTextPremium: { color: '#F59E0B' },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.xl, paddingBottom: 100 },

  section: { marginBottom: SPACING.xl },
  sectionTitle: { ...TYPOGRAPHY.h5, color: COLORS.textPrimary, marginBottom: 4 },
  sectionSubtitle: { fontSize: 12, color: COLORS.textMuted, marginBottom: SPACING.md },

  occasionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  occasionCard: { width: '22%', alignItems: 'center', gap: 6, paddingVertical: SPACING.sm, borderRadius: RADIUS.md, backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border },
  occasionCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  occasionIconWrap: { width: 42, height: 42, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  occasionIconWrapInactive: { width: 42, height: 42, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.borderLight },
  occasionLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
  occasionLabelActive: { color: COLORS.primary },

  vibesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  vibeCard: { width: '47%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: SPACING.md, borderRadius: RADIUS.md, backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border },
  vibeIcon: { fontSize: 20 },
  vibeLabel: { flex: 1, fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  vibeCheck: { width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },

  seasonsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  seasonChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border },
  seasonChipActive: {},
  seasonLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  seasonLabelActive: { color: '#fff' },

  prefsInputWrap: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.border, padding: SPACING.md },
  prefsInput: { flex: 1, fontSize: 15, color: COLORS.textPrimary, minHeight: 80, textAlignVertical: 'top' },

  generateBtnWrap: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.colored, marginBottom: SPACING.sm },
  generateBtnDisabled: { opacity: 0.65 },
  generateBtn: { padding: 20, alignItems: 'center' },
  generateBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  generateBtnText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },

  resultsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.xl, marginBottom: SPACING.sm },
  resultsTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },

  // OutfitCard
  outfitCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, overflow: 'hidden', marginTop: SPACING.md, borderWidth: 1.5, borderColor: COLORS.border },
  outfitCardTop: { borderColor: COLORS.primary, ...SHADOWS.colored },
  outfitCardHeader: { padding: SPACING.lg },
  rankRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rankMedal: { fontSize: 28, lineHeight: 34 },
  rankInfo: { flex: 1 },
  rankTopRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  outfitName: { ...TYPOGRAPHY.h5, color: COLORS.textPrimary, flex: 1 },
  scoreBadge: { borderWidth: 1.5, borderRadius: RADIUS.full, paddingHorizontal: 8, paddingVertical: 2, alignItems: 'center' },
  scoreText: { fontSize: 13, fontWeight: '800' },
  scoreLabel: { fontSize: 10, fontWeight: '600' },
  rankReason: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic' },

  outfitSection: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md },
  sectionLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  itemCard: { width: 80, alignItems: 'center', marginRight: SPACING.sm },
  itemImage: { width: 72, height: 72, borderRadius: RADIUS.md },
  itemImagePlaceholder: { backgroundColor: COLORS.primarySoft, justifyContent: 'center', alignItems: 'center' },
  itemName: { fontSize: 10, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4, lineHeight: 14 },
  itemColorDot: { width: 8, height: 8, borderRadius: 4, marginTop: 3, borderWidth: 1, borderColor: COLORS.border },

  infoBox: { marginHorizontal: SPACING.lg, marginBottom: SPACING.sm, borderRadius: RADIUS.md, padding: SPACING.md },
  infoBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.sm },
  infoBoxTitle: { fontSize: 13, fontWeight: '700' },
  infoBoxText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 4 },
  tipDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary, marginTop: 6 },
  tipText: { flex: 1, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },

  actionRow: { flexDirection: 'row', gap: SPACING.sm, margin: SPACING.lg, marginTop: SPACING.sm },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: RADIUS.md },
  actionBtnSecondary: { borderWidth: 1.5, borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  actionBtnPrimary: { backgroundColor: COLORS.primary },
  actionBtnDone: { opacity: 0.7 },
  actionBtnText: { fontSize: 14, fontWeight: '700' },
});
