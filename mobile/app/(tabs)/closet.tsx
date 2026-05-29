import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, Modal, ActivityIndicator, Image, Alert,
  Animated, ScrollView as RNScrollView, StatusBar, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { QUERY_KEYS } from '../../constants/api';
import Toast from 'react-native-toast-message';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';

const CATEGORIES = [
  'TOPS', 'BOTTOMS', 'DRESSES', 'OUTERWEAR', 'SHOES',
  'ACCESSORIES', 'HATS', 'BAGS', 'JEWELRY', 'SPORTSWEAR', 'UNDERWEAR', 'OTHER',
];

const CATEGORY_LABELS: Record<string, string> = {
  TOPS: 'Tops', BOTTOMS: 'Pantalones', DRESSES: 'Vestidos',
  OUTERWEAR: 'Abrigos', SHOES: 'Zapatos', ACCESSORIES: 'Accesorios',
  HATS: 'Gorras', BAGS: 'Bolsos', JEWELRY: 'Joyería',
  SPORTSWEAR: 'Deportivo', UNDERWEAR: 'Interior', OTHER: 'Otro',
};

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  TOPS: 'shirt-outline', BOTTOMS: 'man-outline', DRESSES: 'shirt-outline',
  OUTERWEAR: 'snow-outline', SHOES: 'footsteps-outline', ACCESSORIES: 'glasses-outline',
  HATS: 'happy-outline', BAGS: 'bag-outline', JEWELRY: 'diamond-outline',
  SPORTSWEAR: 'barbell-outline', UNDERWEAR: 'body-outline', OTHER: 'ellipsis-horizontal-outline',
};

const CATEGORY_COLORS: Record<string, string> = {
  TOPS: '#7C3AED', BOTTOMS: '#2563EB', DRESSES: '#EC4899',
  OUTERWEAR: '#0891B2', SHOES: '#059669', ACCESSORIES: '#D97706',
  HATS: '#7C3AED', BAGS: '#DB2777', JEWELRY: '#CA8A04',
  SPORTSWEAR: '#16A34A', UNDERWEAR: '#6B7280', OTHER: '#9CA3AF',
};

interface ClothingItem {
  id: string;
  name: string;
  category: string;
  color: string;
  brand?: string;
  imageUrl?: string;
  tags: string[];
  description?: string;
}

function AnimatedCard({ item, index, onDelete }: { item: ClothingItem; index: number; onDelete: () => void }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, delay: Math.min(index * 60, 400), useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 70, friction: 10, delay: Math.min(index * 60, 400), useNativeDriver: true }),
    ]).start();
  }, []);

  const catColor = CATEGORY_COLORS[item.category] || COLORS.primary;

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={[styles.cardImageWrap, { backgroundColor: catColor + '15' }]}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
        ) : (
          <View style={styles.cardImagePlaceholder}>
            <Ionicons name={CATEGORY_ICONS[item.category] || 'shirt-outline'} size={30} color={catColor} />
          </View>
        )}
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
        <View style={[styles.catBadge, { backgroundColor: catColor + '18' }]}>
          <Ionicons name={CATEGORY_ICONS[item.category] || 'shirt-outline'} size={11} color={catColor} />
          <Text style={[styles.catBadgeText, { color: catColor }]}>{CATEGORY_LABELS[item.category]}</Text>
        </View>
        <View style={styles.colorRow}>
          <View style={[styles.colorDot, { backgroundColor: item.color.toLowerCase() }]} />
          <Text style={styles.colorText}>{item.color}</Text>
          {item.brand ? <Text style={styles.brandText}> · {item.brand}</Text> : null}
        </View>
      </View>
      <TouchableOpacity onPress={onDelete} style={styles.deleteBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <View style={styles.deleteBtnInner}>
          <Ionicons name="trash-outline" size={16} color={COLORS.error} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ClosetScreen() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', category: 'TOPS', color: '', brand: '', description: '' });
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const fabAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(fabAnim, { toValue: 1, tension: 60, friction: 8, delay: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.CLOTHING, filter, categoryFilter],
    queryFn: async () => {
      const params: any = {};
      if (filter) params.search = filter;
      if (categoryFilter) params.category = categoryFilter;
      const { data } = await api.get('/clothing', { params });
      return data;
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append('data', JSON.stringify({
        name: newItem.name, category: newItem.category, color: newItem.color,
        brand: newItem.brand || undefined, description: newItem.description || undefined,
      }));
      if (selectedImage) {
        formData.append('image', { uri: selectedImage.uri, type: 'image/jpeg', name: 'clothing.jpg' } as any);
      }
      const { data } = await api.post('/clothing', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLOTHING });
      setShowAdd(false);
      setNewItem({ name: '', category: 'TOPS', color: '', brand: '', description: '' });
      setSelectedImage(null);
      Toast.show({ type: 'success', text1: '¡Prenda agregada!', text2: 'Ya está en tu armario' });
    },
    onError: (err: any) => {
      Toast.show({ type: 'error', text1: err.response?.data?.error || 'Error al agregar prenda' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/clothing/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLOTHING });
      Toast.show({ type: 'success', text1: 'Prenda eliminada' });
    },
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [1, 1], quality: 0.8,
    });
    if (!result.canceled) setSelectedImage(result.assets[0]);
  };

  const confirmDelete = (item: ClothingItem) => {
    Alert.alert('Eliminar prenda', `¿Eliminar "${item.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
    ]);
  };

  const items: ClothingItem[] = data?.items || [];
  const total: number = data?.total ?? 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header con gradiente */}
      <LinearGradient colors={['#1E1B4B', '#312E81']} style={styles.header}>
        <Animated.View style={[styles.headerContent, { opacity: headerAnim }]}>
          <View>
            <Text style={styles.title}>Mi Armario</Text>
            <Text style={styles.subtitle}>{total} {total === 1 ? 'prenda' : 'prendas'}</Text>
          </View>
          <Animated.View style={{ transform: [{ scale: fabAnim }] }}>
            <TouchableOpacity onPress={() => setShowAdd(true)} activeOpacity={0.85}>
              <LinearGradient colors={[COLORS.primaryLight, COLORS.accent]} style={styles.addBtn}>
                <Ionicons name="add" size={24} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>

        {/* Buscador */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color="rgba(255,255,255,0.6)" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.search}
            value={filter}
            onChangeText={setFilter}
            placeholder="Buscar prenda..."
            placeholderTextColor="rgba(255,255,255,0.4)"
          />
          {filter ? (
            <TouchableOpacity onPress={() => setFilter('')}>
              <Ionicons name="close-circle" size={18} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          ) : null}
        </View>
      </LinearGradient>

      {/* Chips de categoría */}
      <View style={styles.chipsContainer}>
        <RNScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
          {[null, ...CATEGORIES].map((cat) => {
            const active = categoryFilter === cat;
            const catColor = cat ? CATEGORY_COLORS[cat] : COLORS.primary;
            return (
              <TouchableOpacity
                key={cat || 'all'}
                style={[styles.chip, active && [styles.chipActive, { backgroundColor: catColor }]]}
                onPress={() => setCategoryFilter(cat)}
              >
                {cat && <Ionicons name={CATEGORY_ICONS[cat]} size={12} color={active ? '#fff' : catColor} style={{ marginRight: 3 }} />}
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat ? CATEGORY_LABELS[cat] : 'Todos'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </RNScrollView>
      </View>

      {/* Lista */}
      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando armario...</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <AnimatedCard item={item} index={index} onDelete={() => confirmDelete(item)} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <LinearGradient colors={[COLORS.primarySoft, COLORS.accentSoft]} style={styles.emptyIcon}>
                <Ionicons name="shirt-outline" size={48} color={COLORS.primary} />
              </LinearGradient>
              <Text style={styles.emptyTitle}>Tu armario está vacío</Text>
              <Text style={styles.emptySubtext}>Agrega tus primeras prendas{'\n'}tocando el botón +</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowAdd(true)}>
                <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.emptyBtnInner}>
                  <Ionicons name="add" size={18} color="#fff" />
                  <Text style={styles.emptyBtnText}>Agregar prenda</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Modal agregar prenda */}
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nueva prenda</Text>
            <TouchableOpacity onPress={() => { setShowAdd(false); setSelectedImage(null); }} style={styles.modalClose}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={[1]}
            keyExtractor={() => 'form'}
            showsVerticalScrollIndicator={false}
            renderItem={() => (
              <View style={styles.modalBody}>

                {/* Selector de imagen */}
                <TouchableOpacity style={styles.imagePicker} onPress={pickImage} activeOpacity={0.8}>
                  {selectedImage ? (
                    <>
                      <Image source={{ uri: selectedImage.uri }} style={styles.imagePreview} />
                      <View style={styles.imageEditOverlay}>
                        <Ionicons name="camera" size={20} color="#fff" />
                      </View>
                    </>
                  ) : (
                    <LinearGradient colors={[COLORS.primarySoft, COLORS.accentSoft]} style={styles.imagePlaceholder}>
                      <Ionicons name="camera-outline" size={38} color={COLORS.primary} />
                      <Text style={styles.imagePlaceholderText}>Agregar foto</Text>
                      <Text style={styles.imagePlaceholderSub}>La IA la analizará automáticamente</Text>
                    </LinearGradient>
                  )}
                </TouchableOpacity>

                {/* Campos */}
                {[
                  { field: 'name', label: 'Nombre', placeholder: 'Ej: Camisa azul de botones', icon: 'shirt-outline' as const },
                  { field: 'color', label: 'Color', placeholder: 'Ej: azul marino', icon: 'color-palette-outline' as const },
                  { field: 'brand', label: 'Marca (opcional)', placeholder: 'Ej: Zara, H&M...', icon: 'pricetag-outline' as const },
                ].map(({ field, label, placeholder, icon }) => (
                  <View key={field} style={styles.fieldWrap}>
                    <Text style={styles.fieldLabel}>{label}</Text>
                    <View style={[styles.inputWrap, focusedField === field && styles.inputWrapFocused]}>
                      <Ionicons name={icon} size={16} color={focusedField === field ? COLORS.primary : COLORS.textMuted} style={{ marginRight: 8 }} />
                      <TextInput
                        style={styles.modalInput}
                        value={(newItem as any)[field]}
                        onChangeText={(v) => setNewItem(p => ({ ...p, [field]: v }))}
                        placeholder={placeholder}
                        placeholderTextColor={COLORS.textMuted}
                        onFocus={() => setFocusedField(field)}
                        onBlur={() => setFocusedField(null)}
                      />
                    </View>
                  </View>
                ))}

                <View style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>Descripción (opcional)</Text>
                  <View style={[styles.inputWrap, styles.inputWrapMulti, focusedField === 'desc' && styles.inputWrapFocused]}>
                    <TextInput
                      style={[styles.modalInput, styles.modalInputMulti]}
                      value={newItem.description}
                      onChangeText={(v) => setNewItem(p => ({ ...p, description: v }))}
                      placeholder="Ej: camisa de vestir, tiene rayas finas..."
                      placeholderTextColor={COLORS.textMuted}
                      multiline
                      onFocus={() => setFocusedField('desc')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </View>
                </View>

                {/* Categorías */}
                <Text style={styles.fieldLabel}>Categoría</Text>
                <View style={styles.catGrid}>
                  {CATEGORIES.map((cat) => {
                    const active = newItem.category === cat;
                    const catColor = CATEGORY_COLORS[cat];
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.catChip, active && [styles.catChipActive, { backgroundColor: catColor, borderColor: catColor }]]}
                        onPress={() => setNewItem(p => ({ ...p, category: cat }))}
                      >
                        <Ionicons name={CATEGORY_ICONS[cat]} size={14} color={active ? '#fff' : catColor} />
                        <Text style={[styles.catChipText, active && styles.catChipTextActive, !active && { color: catColor }]}>
                          {CATEGORY_LABELS[cat]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={[styles.saveBtn, (!newItem.name || !newItem.color) && styles.saveBtnDisabled]}
                  onPress={() => addMutation.mutate()}
                  disabled={addMutation.isPending || !newItem.name || !newItem.color}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={(!newItem.name || !newItem.color) ? ['#D1D5DB', '#D1D5DB'] : [COLORS.primary, COLORS.accent]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={styles.saveBtnInner}
                  >
                    {addMutation.isPending ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <>
                        <Ionicons name="checkmark" size={20} color="#fff" />
                        <Text style={styles.saveBtnText}>Guardar prenda</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

              </View>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 16,
    paddingHorizontal: SPACING.xl,
  },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  title: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  addBtn: { width: 46, height: 46, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center', ...SHADOWS.colored },

  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, height: 44 },
  search: { flex: 1, color: '#fff', fontSize: 15, height: 44 },

  chipsContainer: { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  chipsScroll: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, backgroundColor: COLORS.borderLight, borderRadius: RADIUS.full },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#fff' },

  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: COLORS.textMuted, fontSize: 14 },

  list: { padding: SPACING.lg, paddingTop: SPACING.md, paddingBottom: 100 },

  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    padding: SPACING.md, marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  cardImageWrap: { width: 72, height: 72, borderRadius: RADIUS.lg, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  cardImage: { width: 72, height: 72 },
  cardImagePlaceholder: { width: 72, height: 72, justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1, marginLeft: SPACING.md },
  cardName: { ...TYPOGRAPHY.h5, color: COLORS.textPrimary, marginBottom: 5 },
  catBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full, marginBottom: 5, gap: 4 },
  catBadgeText: { fontSize: 11, fontWeight: '700' },
  colorRow: { flexDirection: 'row', alignItems: 'center' },
  colorDot: { width: 10, height: 10, borderRadius: 5, marginRight: 5, borderWidth: 1, borderColor: COLORS.border },
  colorText: { fontSize: 12, color: COLORS.textSecondary },
  brandText: { fontSize: 12, color: COLORS.textMuted },
  deleteBtn: { padding: 4 },
  deleteBtnInner: { width: 32, height: 32, borderRadius: RADIUS.sm, backgroundColor: COLORS.errorSoft, justifyContent: 'center', alignItems: 'center' },

  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 40 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.xl },
  emptyTitle: { ...TYPOGRAPHY.h4, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  emptySubtext: { ...TYPOGRAPHY.body, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.xl },
  emptyBtn: { borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.colored },
  emptyBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // Modal
  modal: { flex: 1, backgroundColor: COLORS.bg },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginTop: SPACING.md },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.xl, paddingVertical: SPACING.lg },
  modalTitle: { ...TYPOGRAPHY.h3, color: COLORS.textPrimary },
  modalClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.borderLight, justifyContent: 'center', alignItems: 'center' },
  modalBody: { paddingHorizontal: SPACING.xl, paddingBottom: 60 },

  imagePicker: { alignSelf: 'center', marginBottom: SPACING.xl, borderRadius: RADIUS.xl, overflow: 'hidden' },
  imagePreview: { width: 150, height: 150, borderRadius: RADIUS.xl },
  imageEditOverlay: { position: 'absolute', bottom: 0, right: 0, left: 0, height: 40, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  imagePlaceholder: { width: 150, height: 150, justifyContent: 'center', alignItems: 'center', gap: 6 },
  imagePlaceholderText: { color: COLORS.primary, fontSize: 14, fontWeight: '700' },
  imagePlaceholderSub: { color: COLORS.textMuted, fontSize: 11, textAlign: 'center', paddingHorizontal: 10 },

  fieldWrap: { marginBottom: SPACING.lg },
  fieldLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: SPACING.md },
  inputWrapFocused: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  inputWrapMulti: { alignItems: 'flex-start', paddingVertical: SPACING.sm },
  modalInput: { flex: 1, height: 48, fontSize: 15, color: COLORS.textPrimary },
  modalInputMulti: { height: 80, textAlignVertical: 'top', paddingTop: 4 },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.xl },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: COLORS.surface, borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: COLORS.border },
  catChipActive: {},
  catChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  catChipTextActive: { color: '#fff' },

  saveBtn: { borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.colored, marginTop: SPACING.sm },
  saveBtnDisabled: { opacity: 0.5, shadowOpacity: 0 },
  saveBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 17 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
