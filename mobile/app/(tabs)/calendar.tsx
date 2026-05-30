import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Image, ActivityIndicator, Platform, StatusBar, Animated,
  Dimensions, PanResponder,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { QUERY_KEYS } from '../../constants/api';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MONTH_NAMES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAY_NAMES = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

interface CalendarEntry {
  id: string;
  wornDate: string;
  notes?: string;
  outfit: {
    id: string;
    name: string;
    occasion?: string;
    items: { clothingItem: { id: string; name: string; imageUrl?: string } }[];
  };
}

// ── Celda animada del calendario ─────────────────────────────────
function CalendarCell({ day, hasOutfit, isToday, isSelected, onPress, delay }: {
  day: number;
  hasOutfit: boolean;
  isToday: boolean;
  isSelected: boolean;
  onPress: () => void;
  delay: number;
}) {
  const scaleAnim = useRef(new Animated.Value(0.6)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  const dotScaleAnim = useRef(new Animated.Value(hasOutfit ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, tension: 120, friction: 8, delay, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 250, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.spring(dotScaleAnim, {
      toValue: hasOutfit ? 1 : 0,
      tension: 200,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [hasOutfit]);

  const handlePressIn = () => {
    Animated.spring(pressAnim, { toValue: 0.82, tension: 300, friction: 10, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(pressAnim, { toValue: 1, tension: 300, friction: 10, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={[
      cellStyles.wrap,
      { opacity: opacityAnim, transform: [{ scale: Animated.multiply(scaleAnim, pressAnim) }] },
    ]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        style={[
          cellStyles.cell,
          isToday && cellStyles.today,
          isSelected && cellStyles.selected,
          hasOutfit && !isSelected && !isToday && cellStyles.withOutfit,
        ]}
      >
        {isSelected && (
          <LinearGradient
            colors={[COLORS.primary, COLORS.accent]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        )}
        <Text style={[
          cellStyles.text,
          isToday && !isSelected && cellStyles.textToday,
          isSelected && cellStyles.textSelected,
          hasOutfit && !isSelected && !isToday && cellStyles.textWithOutfit,
        ]}>{day}</Text>
        <Animated.View style={[
          cellStyles.dot,
          isSelected && cellStyles.dotSelected,
          isToday && !isSelected && cellStyles.dotToday,
          { transform: [{ scale: dotScaleAnim }] },
        ]} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const cellStyles = StyleSheet.create({
  wrap: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
  cell: {
    flex: 1, borderRadius: RADIUS.md,
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  today: { backgroundColor: COLORS.primarySoft, borderWidth: 1.5, borderColor: COLORS.primary },
  selected: {},
  withOutfit: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  text: { fontSize: 13, color: COLORS.textMuted, fontWeight: '500' },
  textToday: { color: COLORS.primary, fontWeight: '800' },
  textSelected: { color: '#fff', fontWeight: '800' },
  textWithOutfit: { color: COLORS.textPrimary, fontWeight: '700' },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.primary, marginTop: 2 },
  dotSelected: { backgroundColor: 'rgba(255,255,255,0.8)' },
  dotToday: { backgroundColor: COLORS.primary },
});

// ── Stat animada ──────────────────────────────────────────────────
function AnimatedStat({ value, label, icon, color, delay }: {
  value: number; label: string; icon: string; color: string; delay: number;
}) {
  const slideAnim = useRef(new Animated.Value(20)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const countAnim = useRef(new Animated.Value(0)).current;
  const [displayVal, setDisplayVal] = useState(0);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, { toValue: 0, tension: 80, friction: 9, delay, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, delay, useNativeDriver: true }),
      Animated.timing(countAnim, { toValue: value, duration: 800, delay: delay + 100, useNativeDriver: false }),
    ]).start();
    countAnim.addListener(({ value: v }) => setDisplayVal(Math.round(v)));
    return () => countAnim.removeAllListeners();
  }, [value]);

  return (
    <Animated.View style={[statStyles.box, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={[statStyles.iconWrap, { backgroundColor: color + '18' }]}>
        <Text style={statStyles.icon}>{icon}</Text>
      </View>
      <Text style={[statStyles.number, { color }]}>{displayVal}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </Animated.View>
  );
}

const statStyles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', gap: 4 },
  iconWrap: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 2 },
  icon: { fontSize: 16 },
  number: { fontSize: 22, fontWeight: '900' },
  label: { fontSize: 10, color: COLORS.textMuted, textAlign: 'center', fontWeight: '600' },
});

// ── Card de outfit por día ────────────────────────────────────────
function OutfitDayCard({ entry, index }: { entry: CalendarEntry; index: number }) {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, { toValue: 0, tension: 80, friction: 9, delay: index * 80, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, delay: index * 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 120, friction: 10, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  const images = entry.outfit.items
    .filter(i => i.clothingItem.imageUrl)
    .slice(0, 3)
    .map(i => i.clothingItem.imageUrl!);

  const wornDate = new Date(entry.wornDate);
  const dayNum = wornDate.getDate();
  const monthShort = MONTH_NAMES[wornDate.getMonth()].slice(0, 3);

  return (
    <Animated.View style={[
      cardStyles.card,
      { opacity: opacityAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] },
    ]}>
      {/* Fecha lateral */}
      <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={cardStyles.dateBadge}>
        <Text style={cardStyles.dateDay}>{dayNum}</Text>
        <Text style={cardStyles.dateMonth}>{monthShort}</Text>
      </LinearGradient>

      {/* Imágenes apiladas */}
      <View style={cardStyles.imagesWrap}>
        {images.length > 0 ? images.map((uri, i) => (
          <Image
            key={i}
            source={{ uri }}
            style={[cardStyles.img, { marginLeft: i > 0 ? -16 : 0, zIndex: images.length - i }]}
          />
        )) : (
          <View style={[cardStyles.img, cardStyles.imgPlaceholder]}>
            <Ionicons name="shirt-outline" size={20} color={COLORS.primary} />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={cardStyles.info}>
        <Text style={cardStyles.name} numberOfLines={1}>{entry.outfit.name}</Text>
        <View style={cardStyles.tagsRow}>
          {entry.outfit.occasion && (
            <View style={cardStyles.tag}>
              <Ionicons name="location-outline" size={10} color={COLORS.primary} />
              <Text style={cardStyles.tagText}>{entry.outfit.occasion}</Text>
            </View>
          )}
          <View style={[cardStyles.tag, { backgroundColor: COLORS.successSoft }]}>
            <Ionicons name="shirt-outline" size={10} color={COLORS.success} />
            <Text style={[cardStyles.tagText, { color: COLORS.success }]}>{entry.outfit.items.length} prendas</Text>
          </View>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </Animated.View>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    padding: SPACING.md, marginBottom: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border,
    gap: SPACING.md, ...SHADOWS.sm,
  },
  dateBadge: {
    width: 44, height: 52, borderRadius: RADIUS.md,
    justifyContent: 'center', alignItems: 'center',
  },
  dateDay: { fontSize: 18, fontWeight: '900', color: '#fff', lineHeight: 22 },
  dateMonth: { fontSize: 9, fontWeight: '700', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' },
  imagesWrap: { flexDirection: 'row', alignItems: 'center' },
  img: { width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 2, borderColor: '#fff' },
  imgPlaceholder: { backgroundColor: COLORS.primarySoft, justifyContent: 'center', alignItems: 'center' },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  tagsRow: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.primarySoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.full },
  tagText: { fontSize: 10, fontWeight: '600', color: COLORS.primary },
});

// ── Pantalla principal ────────────────────────────────────────────
export default function CalendarScreen() {
  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth() + 1);
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // Animaciones de transición de mes
  const slideAnim = useRef(new Animated.Value(0)).current;
  const headerFade = useRef(new Animated.Value(0)).current;
  const gridFade = useRef(new Animated.Value(1)).current;

  // Swipe para cambiar mes
  const panResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dy) < 40,
    onPanResponderRelease: (_, g) => {
      if (g.dx < -50) animateMonth('next');
      else if (g.dx > 50) animateMonth('prev');
    },
  })).current;

  const animateMonth = useCallback((dir: 'prev' | 'next') => {
    const toValue = dir === 'next' ? -SCREEN_WIDTH * 0.3 : SCREEN_WIDTH * 0.3;
    Animated.sequence([
      Animated.parallel([
        Animated.timing(gridFade, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue, duration: 150, useNativeDriver: true }),
      ]),
    ]).start(() => {
      slideAnim.setValue(dir === 'next' ? SCREEN_WIDTH * 0.3 : -SCREEN_WIDTH * 0.3);
      if (dir === 'next') {
        if (currentMonth === 12) { setCurrentMonth(1); setCurrentYear(y => y + 1); }
        else setCurrentMonth(m => m + 1);
      } else {
        if (currentMonth === 1) { setCurrentMonth(12); setCurrentYear(y => y - 1); }
        else setCurrentMonth(m => m - 1);
      }
      setSelectedDay(null);
      Animated.parallel([
        Animated.timing(gridFade, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 120, friction: 10, useNativeDriver: true }),
      ]).start();
    });
  }, [currentMonth]);

  useEffect(() => {
    Animated.timing(headerFade, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.CALENDAR, currentMonth, currentYear],
    queryFn: async () => {
      const { data } = await api.get(`/outfits/calendar?month=${currentMonth}&year=${currentYear}`);
      return data;
    },
  });

  const entries: CalendarEntry[] = data?.entries || [];

  const entriesByDay: Record<number, CalendarEntry[]> = {};
  entries.forEach(entry => {
    const day = new Date(entry.wornDate).getDate();
    if (!entriesByDay[day]) entriesByDay[day] = [];
    entriesByDay[day].push(entry);
  });

  const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const todayDay = now.getMonth() + 1 === currentMonth && now.getFullYear() === currentYear ? now.getDate() : -1;
  const daysWithOutfit = new Set(Object.keys(entriesByDay).map(Number));

  const calendarCells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedEntries = selectedDay ? (entriesByDay[selectedDay] || []) : [];
  const uniquePrendas = new Set(entries.flatMap(e => e.outfit.items.map(i => i.clothingItem.id))).size;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={['#0F172A', '#1E1B4B', '#312E81']} style={styles.header}>
        <Animated.View style={{ opacity: headerFade }}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>Calendario</Text>
              <Text style={styles.subtitle}>Tu historial de looks · {currentYear}</Text>
            </View>
            <LinearGradient colors={[COLORS.primary + '40', COLORS.accent + '30']} style={styles.headerBadge}>
              <Ionicons name="calendar" size={20} color={COLORS.primaryLight} />
            </LinearGradient>
          </View>
        </Animated.View>
      </LinearGradient>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Navegador de mes */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={() => animateMonth('prev')} style={styles.monthBtn} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Animated.Text style={[styles.monthTitle, { opacity: gridFade }]}>
            {MONTH_NAMES[currentMonth - 1]} {currentYear}
          </Animated.Text>
          <TouchableOpacity onPress={() => animateMonth('next')} style={styles.monthBtn} activeOpacity={0.7}>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Grid del calendario */}
        <Animated.View
          style={[styles.calendarCard, { opacity: gridFade, transform: [{ translateX: slideAnim }] }]}
          {...panResponder.panHandlers}
        >
          {/* Cabecera días */}
          <View style={styles.weekRow}>
            {DAY_NAMES.map((d, i) => (
              <Text key={d} style={[styles.weekDay, i === 0 && { color: COLORS.error }]}>{d}</Text>
            ))}
          </View>

          {/* Celdas */}
          {isLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color={COLORS.primary} size="large" />
              <Text style={styles.loadingText}>Cargando...</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {calendarCells.map((day, i) => {
                if (!day) return <View key={`e-${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
                return (
                  <CalendarCell
                    key={day}
                    day={day}
                    hasOutfit={daysWithOutfit.has(day)}
                    isToday={day === todayDay}
                    isSelected={day === selectedDay}
                    onPress={() => setSelectedDay(day === selectedDay ? null : day)}
                    delay={Math.min(i * 18, 300)}
                  />
                );
              })}
            </View>
          )}

          {/* Leyenda */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.legendText}>Con outfit</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.primarySoft, borderWidth: 1.5, borderColor: COLORS.primary }]} />
              <Text style={styles.legendText}>Hoy</Text>
            </View>
          </View>
        </Animated.View>

        {/* Stats animadas */}
        <View style={styles.statsCard}>
          <AnimatedStat value={entries.length} label="Looks usados" icon="👗" color={COLORS.primary} delay={200} />
          <View style={styles.statDivider} />
          <AnimatedStat value={daysWithOutfit.size} label="Días registrados" icon="📅" color={COLORS.accent} delay={350} />
          <View style={styles.statDivider} />
          <AnimatedStat value={uniquePrendas} label="Prendas usadas" icon="✨" color="#F59E0B" delay={500} />
        </View>

        {/* Panel del día seleccionado */}
        {selectedDay !== null && (
          <View style={styles.daySection}>
            <View style={styles.daySectionHeader}>
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.daySectionBadge}>
                <Text style={styles.daySectionBadgeText}>{selectedDay}</Text>
              </LinearGradient>
              <View>
                <Text style={styles.daySectionTitle}>{MONTH_NAMES[currentMonth - 1]} {currentYear}</Text>
                <Text style={styles.daySectionSub}>
                  {selectedEntries.length === 0 ? 'Sin look registrado' : `${selectedEntries.length} look${selectedEntries.length > 1 ? 's' : ''}`}
                </Text>
              </View>
            </View>

            {selectedEntries.length === 0 ? (
              <View style={styles.emptyDay}>
                <Text style={styles.emptyDayEmoji}>👗</Text>
                <Text style={styles.emptyDayText}>No usaste ningún outfit registrado este día</Text>
              </View>
            ) : (
              selectedEntries.map((entry, i) => (
                <OutfitDayCard key={entry.id} entry={entry} index={i} />
              ))
            )}
          </View>
        )}

        {/* Lista del mes si no hay día seleccionado */}
        {selectedDay === null && entries.length > 0 && (
          <View style={styles.daySection}>
            <Text style={styles.sectionTitle}>Looks este mes</Text>
            {entries.slice(0, 15).map((entry, i) => (
              <OutfitDayCard key={entry.id} entry={entry} index={i} />
            ))}
          </View>
        )}

        {/* Estado vacío */}
        {selectedDay === null && entries.length === 0 && !isLoading && (
          <View style={styles.emptyMonth}>
            <LinearGradient colors={[COLORS.primarySoft, COLORS.accentSoft]} style={styles.emptyIcon}>
              <Text style={{ fontSize: 40 }}>📅</Text>
            </LinearGradient>
            <Text style={styles.emptyTitle}>Sin looks este mes</Text>
            <Text style={styles.emptySubtext}>
              Genera un outfit con IA y toca{'\n'}"Usar hoy" para registrarlo aquí
            </Text>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: SPACING.xl,
    paddingHorizontal: SPACING.xl,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
  headerBadge: {
    width: 48, height: 48, borderRadius: RADIUS.lg,
    justifyContent: 'center', alignItems: 'center',
  },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.lg, paddingBottom: 110 },

  monthNav: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: SPACING.md,
  },
  monthBtn: {
    width: 40, height: 40, borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm,
  },
  monthTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },

  calendarCard: {
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xxl,
    padding: SPACING.md, marginBottom: SPACING.lg,
    borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.md,
  },
  weekRow: { flexDirection: 'row', marginBottom: SPACING.sm, paddingHorizontal: 2 },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: COLORS.textMuted },

  grid: { flexDirection: 'row', flexWrap: 'wrap' },

  loadingBox: { height: 220, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 13, color: COLORS.textMuted },

  legend: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.xl, marginTop: SPACING.md, paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },

  statsCard: {
    flexDirection: 'row', backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xxl, padding: SPACING.xl,
    marginBottom: SPACING.xl, borderWidth: 1, borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  statDivider: { width: 1, backgroundColor: COLORS.borderLight, marginHorizontal: SPACING.sm },

  daySection: { marginBottom: SPACING.xl },
  daySectionHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.lg },
  daySectionBadge: { width: 52, height: 60, borderRadius: RADIUS.lg, justifyContent: 'center', alignItems: 'center' },
  daySectionBadgeText: { fontSize: 22, fontWeight: '900', color: '#fff' },
  daySectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  daySectionSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },

  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.md },

  emptyDay: { alignItems: 'center', paddingVertical: SPACING.xxl, gap: SPACING.sm, backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed' },
  emptyDayEmoji: { fontSize: 36 },
  emptyDayText: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', paddingHorizontal: SPACING.xl },

  emptyMonth: { alignItems: 'center', paddingTop: SPACING.xxl, gap: SPACING.lg },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { ...TYPOGRAPHY.h4, color: COLORS.textPrimary },
  emptySubtext: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
});
