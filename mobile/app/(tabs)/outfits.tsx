import { useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Image, Alert, ActivityIndicator, Animated, Platform, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { QUERY_KEYS } from '../../constants/api';
import Toast from 'react-native-toast-message';
import { router } from 'expo-router';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';

interface Outfit {
  id: string;
  name: string;
  occasion?: string;
  season?: string;
  aiGenerated: boolean;
  rating?: number;
  items: { clothingItem: { id: string; name: string; imageUrl?: string } }[];
}

const SEASON_COLORS: Record<string, string> = {
  SPRING: '#10B981', SUMMER: '#F59E0B', AUTUMN: '#EF4444', WINTER: '#3B82F6',
};
const SEASON_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  SPRING: 'flower-outline', SUMMER: 'sunny-outline', AUTUMN: 'leaf-outline', WINTER: 'snow-outline',
};

function OutfitCard({ item, index, onDelete }: { item: Outfit; index: number; onDelete: () => void }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, delay: Math.min(index * 80, 500), useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 65, friction: 9, delay: Math.min(index * 80, 500), useNativeDriver: true }),
    ]).start();
  }, []);

  const seasonColor = item.season ? SEASON_COLORS[item.season] : COLORS.primary;
  const seasonIcon = item.season ? SEASON_ICONS[item.season] : 'calendar-outline';

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {/* Imágenes collage */}
      <View style={styles.collage}>
        {item.items.slice(0, 4).map(({ clothingItem }, i) => (
          clothingItem.imageUrl ? (
            <Image key={clothingItem.id} source={{ uri: clothingItem.imageUrl }} style={styles.collageImage} />
          ) : (
            <View key={clothingItem.id} style={[styles.collageImage, styles.collagePlaceholder, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="shirt-outline" size={20} color={COLORS.primary} />
            </View>
          )
        ))}
        {item.items.length > 4 && (
          <View style={[styles.collageImage, styles.collageMore]}>
            <Text style={styles.collageMoreText}>+{item.items.length - 4}</Text>
          </View>
        )}
        {item.items.length === 0 && (
          <View style={styles.collageEmpty}>
            <Ionicons name="shirt-outline" size={32} color={COLORS.textMuted} />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.cardInfo}>
        <View style={styles.cardTopRow}>
          <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
          <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={16} color={COLORS.error} />
          </TouchableOpacity>
        </View>

        <View style={styles.tagsRow}>
          {item.aiGenerated && (
            <View style={styles.aiBadge}>
              <Ionicons name="sparkles" size={11} color={COLORS.primary} />
              <Text style={styles.aiBadgeText}>Vesti</Text>
            </View>
          )}
          {item.season && (
            <View style={[styles.seasonBadge, { backgroundColor: seasonColor + '18' }]}>
              <Ionicons name={seasonIcon} size={11} color={seasonColor} />
              <Text style={[styles.seasonBadgeText, { color: seasonColor }]}>{item.season}</Text>
            </View>
          )}
          {item.occasion && (
            <View style={styles.occasionBadge}>
              <Text style={styles.occasionBadgeText} numberOfLines={1}>{item.occasion}</Text>
            </View>
          )}
        </View>

        <Text style={styles.itemCount}>
          {item.items.length} {item.items.length === 1 ? 'prenda' : 'prendas'}
        </Text>
      </View>
    </Animated.View>
  );
}

export default function OutfitsScreen() {
  const queryClient = useQueryClient();
  const headerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(headerAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.OUTFITS,
    queryFn: async () => {
      const { data } = await api.get('/outfits');
      return data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/outfits/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.OUTFITS });
      Toast.show({ type: 'success', text1: 'Outfit eliminado' });
    },
  });

  const confirmDelete = (outfit: Outfit) => {
    Alert.alert('Eliminar outfit', `¿Eliminar "${outfit.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => deleteMutation.mutate(outfit.id) },
    ]);
  };

  const outfits: Outfit[] = data?.outfits || [];

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#1E1B4B', '#312E81']} style={styles.loadingHeader} />
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando outfits...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <LinearGradient colors={['#1E1B4B', '#312E81']} style={styles.header}>
        <Animated.View style={[styles.headerContent, { opacity: headerAnim }]}>
          <View>
            <Text style={styles.title}>Mis Outfits</Text>
            <Text style={styles.subtitle}>{outfits.length} {outfits.length === 1 ? 'combinación guardada' : 'combinaciones guardadas'}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/generate')} activeOpacity={0.85}>
            <LinearGradient colors={[COLORS.primaryLight, COLORS.accent]} style={styles.addBtn}>
              <Ionicons name="color-wand" size={20} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>

      <FlatList
        data={outfits}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <OutfitCard item={item} index={index} onDelete={() => confirmDelete(item)} />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <LinearGradient colors={[COLORS.primarySoft, COLORS.accentSoft]} style={styles.emptyIcon}>
              <Ionicons name="sparkles-outline" size={48} color={COLORS.primary} />
            </LinearGradient>
            <Text style={styles.emptyTitle}>Sin outfits guardados</Text>
            <Text style={styles.emptySubtext}>Genera tu primer outfit con IA{'\n'}y guárdalo aquí</Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push('/(tabs)/generate')}
              activeOpacity={0.85}
            >
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.emptyBtnInner}>
                <Ionicons name="color-wand" size={18} color="#fff" />
                <Text style={styles.emptyBtnText}>Generar outfit con IA</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  loadingContainer: { flex: 1, backgroundColor: COLORS.bg },
  loadingHeader: { height: 120 },
  loadingContent: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: COLORS.textMuted, fontSize: 14 },

  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: SPACING.xl,
    paddingHorizontal: SPACING.xl,
  },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  addBtn: { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center', ...SHADOWS.colored },

  list: { padding: SPACING.lg, paddingBottom: 100 },

  card: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    marginBottom: SPACING.md, overflow: 'hidden',
    ...SHADOWS.sm,
  },
  collage: { height: 130, flexDirection: 'row', backgroundColor: COLORS.surfaceElevated },
  collageImage: { flex: 1, height: 130 },
  collagePlaceholder: { justifyContent: 'center', alignItems: 'center' },
  collageMore: { justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.primary },
  collageMoreText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  collageEmpty: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.surfaceElevated },

  cardInfo: { padding: SPACING.lg, paddingTop: SPACING.md },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.sm },
  cardName: { ...TYPOGRAPHY.h5, color: COLORS.textPrimary, flex: 1, marginRight: SPACING.sm },
  deleteBtn: { width: 30, height: 30, borderRadius: RADIUS.sm, backgroundColor: COLORS.errorSoft, justifyContent: 'center', alignItems: 'center' },

  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  aiBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  aiBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.primary },
  seasonBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  seasonBadgeText: { fontSize: 11, fontWeight: '700' },
  occasionBadge: { backgroundColor: COLORS.borderLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  occasionBadgeText: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  itemCount: { fontSize: 12, color: COLORS.textMuted },

  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 40 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.xl },
  emptyTitle: { ...TYPOGRAPHY.h4, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  emptySubtext: { ...TYPOGRAPHY.body, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.xl },
  emptyBtn: { borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.colored },
  emptyBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
