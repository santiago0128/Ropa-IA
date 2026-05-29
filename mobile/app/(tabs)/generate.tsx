import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Image, TextInput, Platform, StatusBar, Animated,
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

interface OutfitResult {
  outfit_name: string;
  occasion: string;
  season: string;
  style_explanation: string;
  styling_tips: string[];
  color_harmony: string;
  selected_item_ids: string[];
}

interface ClothingItem {
  id: string;
  name: string;
  imageUrl?: string;
  color: string;
  category: string;
}

function OutfitCard({ outfit, items, onSave, saving, saved, index }: {
  outfit: OutfitResult;
  items: ClothingItem[];
  onSave: () => void;
  saving: boolean;
  saved: boolean;
  index: number;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: index * 150, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 9, delay: index * 150, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[styles.outfitCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {/* Header del outfit */}
      <LinearGradient colors={[COLORS.primary + '18', COLORS.accent + '12']} style={styles.outfitCardHeader}>
        <View style={styles.outfitCardHeaderLeft}>
          <View style={styles.aiBadge}>
            <Ionicons name="sparkles" size={12} color={COLORS.primary} />
            <Text style={styles.aiBadgeText}>Vesti Look</Text>
          </View>
          <Text style={styles.outfitName}>{outfit.outfit_name}</Text>
          <Text style={styles.outfitMeta}>{outfit.occasion} · {outfit.season}</Text>
        </View>
      </LinearGradient>

      {/* Prendas seleccionadas */}
      <View style={styles.outfitSection}>
        <Text style={styles.sectionLabel}>Prendas del outfit</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.itemsRow}>
          {items.map((item) => (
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

      <TouchableOpacity
        style={[styles.saveBtn, saved && styles.saveBtnSaved]}
        onPress={onSave}
        disabled={saving || saved}
        activeOpacity={0.85}
      >
        {saving ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : saved ? (
          <View style={styles.saveBtnRow}>
            <Ionicons name="checkmark-circle" size={18} color="#fff" />
            <Text style={styles.saveBtnText}>Guardado en mi armario</Text>
          </View>
        ) : (
          <LinearGradient colors={[COLORS.success, '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveBtnGradient}>
            <Ionicons name="bookmark" size={18} color="#fff" />
            <Text style={styles.saveBtnText}>Guardar outfit</Text>
          </LinearGradient>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function GenerateScreen() {
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const [occasion, setOccasion] = useState('');
  const [season, setSeason] = useState('');
  const [preferences, setPreferences] = useState('');
  const [mode, setMode] = useState<'single' | 'multiple'>('single');
  const [result, setResult] = useState<any>(null);
  const [savedOutfits, setSavedOutfits] = useState<Set<number>>(new Set());

  const generateMutation = useMutation({
    mutationFn: async () => {
      // Enviamos el perfil del usuario para personalización
      const profileContext = user ? {
        gender: user.gender,
        age: user.age,
        stylePreferences: user.stylePreferences,
      } : {};
      const { data } = await api.post('/outfits/generate', {
        occasion: occasion || undefined,
        season: season || undefined,
        preferences: preferences || undefined,
        mode,
        ...profileContext,
      });
      return data;
    },
    onSuccess: (data) => {
      setResult(data);
      setSavedOutfits(new Set());
      if (data.creditsRemaining !== null && user) {
        updateUser({ creditsRemaining: data.creditsRemaining });
      }
    },
    onError: (err: any) => {
      const code = err.response?.data?.code;
      const msg = err.response?.data?.error || 'Error al generar look';
      if (code === 'NO_CREDITS') {
        Toast.show({
          type: 'error',
          text1: 'Sin consultas disponibles',
          text2: 'Toca aquí para comprar más o suscribirte',
          onPress: () => router.push('/planes'),
          visibilityTime: 5000,
        });
      } else {
        Toast.show({ type: 'error', text1: msg, visibilityTime: 4000 });
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async ({ outfit, items }: { outfit: OutfitResult; items: ClothingItem[] }) => {
      const { data } = await api.post('/outfits', {
        name: outfit.outfit_name,
        occasion: outfit.occasion,
        season: outfit.season,
        clothingItemIds: items.map(i => i.id),
        aiGenerated: true,
        aiResponse: outfit.style_explanation,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.OUTFITS });
      Toast.show({ type: 'success', text1: '¡Outfit guardado!', text2: 'Puedes verlo en la pestaña Outfits' });
    },
    onError: () => Toast.show({ type: 'error', text1: 'Error al guardar outfit' }),
  });

  const handleSave = (outfit: OutfitResult, items: ClothingItem[], index: number) => {
    saveMutation.mutate({ outfit, items }, {
      onSuccess: () => setSavedOutfits(prev => new Set([...prev, index])),
    });
  };

  const credits = user?.subscriptionTier === 'PREMIUM' ? '∞' : user?.creditsRemaining ?? 0;
  const isPremium = user?.subscriptionTier === 'PREMIUM';

  const GENDER_LABEL: Record<string, string> = {
    MALE: 'Hombre', FEMALE: 'Mujer', NON_BINARY: 'No binario', PREFER_NOT: '',
  };

  const profileTag = user?.gender && user.gender !== 'PREFER_NOT'
    ? `${GENDER_LABEL[user.gender]}${user.age ? `, ${user.age} años` : ''}`
    : null;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <LinearGradient colors={['#0F172A', '#1E1B4B']} style={styles.header}>
        <View>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>Tu Look</Text>
              <Text style={styles.subtitle}>
                {profileTag ? `Vistiendo para: ${profileTag}` : 'Te vestimos a tu medida'}
              </Text>
            </View>
            <View style={[styles.creditsChip, isPremium && styles.creditsChipPremium]}>
              <Ionicons name={isPremium ? 'diamond' : 'flash'} size={14} color={isPremium ? '#F59E0B' : COLORS.primaryLight} />
              <Text style={[styles.creditsText, isPremium && styles.creditsTextPremium]}>{credits}</Text>
            </View>
          </View>

          {/* Selector de modo */}
          <View style={styles.modeRow}>
            {[
              { value: 'single', label: 'El look ideal', icon: 'color-wand-outline' as const },
              { value: 'multiple', label: 'Varios looks', icon: 'grid-outline' as const },
            ].map(({ value, label, icon }) => (
              <TouchableOpacity
                key={value}
                style={[styles.modeBtn, mode === value && styles.modeBtnActive]}
                onPress={() => setMode(value as 'single' | 'multiple')}
              >
                <Ionicons name={icon} size={16} color={mode === value ? COLORS.primary : 'rgba(255,255,255,0.5)'} />
                <Text style={[styles.modeBtnText, mode === value && styles.modeBtnTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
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
                  onPress={() => setOccasion(active ? '' : label)}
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
                <Text style={styles.generateBtnText}>Creando tu look...</Text>
              </View>
            ) : (
              <View style={styles.generateBtnRow}>
                <Ionicons name="color-wand" size={22} color="#fff" />
                <Text style={styles.generateBtnText}>
                  {mode === 'multiple' ? 'Crear varios looks' : 'Crear mi look ideal'}
                </Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Resultados */}
        {result?.mode === 'single' && result.suggestion && (
          <OutfitCard
            outfit={result.suggestion}
            items={result.selectedItems || []}
            onSave={() => handleSave(result.suggestion, result.selectedItems, 0)}
            saving={saveMutation.isPending}
            saved={savedOutfits.has(0)}
            index={0}
          />
        )}

        {result?.mode === 'multiple' && result.outfits?.map((outfit: any, i: number) => (
          <OutfitCard
            key={i}
            outfit={outfit}
            items={outfit.selectedItems || []}
            onSave={() => handleSave(outfit, outfit.selectedItems, i)}
            saving={saveMutation.isPending}
            saved={savedOutfits.has(i)}
            index={i}
          />
        ))}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.xl,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.lg },
  title: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  creditsChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full },
  creditsChipPremium: { backgroundColor: 'rgba(245,158,11,0.2)' },
  creditsText: { color: COLORS.primaryLight, fontWeight: '700', fontSize: 14 },
  creditsTextPremium: { color: '#F59E0B' },

  modeRow: { flexDirection: 'row', gap: SPACING.sm, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: RADIUS.md, padding: 4 },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: RADIUS.sm - 2 },
  modeBtnActive: { backgroundColor: '#fff' },
  modeBtnText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  modeBtnTextActive: { color: COLORS.primary },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.xl, paddingBottom: 100 },

  section: { marginBottom: SPACING.xl },
  sectionTitle: { ...TYPOGRAPHY.h5, color: COLORS.textPrimary, marginBottom: SPACING.md },

  occasionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  occasionCard: { width: '22%', alignItems: 'center', gap: 6, paddingVertical: SPACING.sm, borderRadius: RADIUS.md, backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border },
  occasionCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  occasionIconWrap: { width: 42, height: 42, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  occasionIconWrapInactive: { width: 42, height: 42, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.borderLight },
  occasionLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
  occasionLabelActive: { color: COLORS.primary },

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

  // OutfitCard
  outfitCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, overflow: 'hidden', marginTop: SPACING.xl, ...SHADOWS.md },
  outfitCardHeader: { padding: SPACING.xl, paddingBottom: SPACING.lg },
  outfitCardHeaderLeft: { flex: 1 },
  aiBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primarySoft, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full, marginBottom: SPACING.sm },
  aiBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.primary },
  outfitName: { ...TYPOGRAPHY.h3, color: COLORS.textPrimary, marginBottom: 4 },
  outfitMeta: { fontSize: 13, color: COLORS.textSecondary },
  outfitSection: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.lg },
  sectionLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.md },
  itemsRow: { marginLeft: -4 },
  itemCard: { width: 88, alignItems: 'center', marginRight: SPACING.sm },
  itemImage: { width: 80, height: 80, borderRadius: RADIUS.md },
  itemImagePlaceholder: { backgroundColor: COLORS.primarySoft, justifyContent: 'center', alignItems: 'center' },
  itemName: { fontSize: 11, color: COLORS.textSecondary, textAlign: 'center', marginTop: 5, lineHeight: 15 },
  itemColorDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4, borderWidth: 1, borderColor: COLORS.border },
  infoBox: { marginHorizontal: SPACING.xl, marginBottom: SPACING.sm, borderRadius: RADIUS.md, padding: SPACING.md },
  infoBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.sm },
  infoBoxTitle: { fontSize: 13, fontWeight: '700' },
  infoBoxText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 4 },
  tipDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary, marginTop: 6 },
  tipText: { flex: 1, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  saveBtn: { margin: SPACING.xl, marginTop: SPACING.md, borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: '#9CA3AF' },
  saveBtnSaved: { backgroundColor: '#9CA3AF' },
  saveBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 15 },
  saveBtnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 15 },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
