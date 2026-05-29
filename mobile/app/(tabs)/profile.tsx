import { useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Image, ActivityIndicator, Linking, Platform, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import api from '../../utils/api';
import { QUERY_KEYS } from '../../constants/api';
import Toast from 'react-native-toast-message';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';

const PLAN_CONFIG = {
  FREE: { label: 'Gratuito', color: '#6B7280', icon: 'person-circle-outline' as const, gradient: ['#6B7280', '#9CA3AF'] as [string, string] },
  BASIC: { label: 'Básico', color: '#2563EB', icon: 'star-outline' as const, gradient: ['#2563EB', '#3B82F6'] as [string, string] },
  PREMIUM: { label: 'Premium', color: '#7C3AED', icon: 'diamond' as const, gradient: ['#7C3AED', '#EC4899'] as [string, string] },
};

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: QUERY_KEYS.STATS,
    queryFn: async () => {
      const { data } = await api.get('/users/stats');
      return data;
    },
  });

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handleUpgrade = () => router.push('/planes');

  const plan = PLAN_CONFIG[user?.subscriptionTier || 'FREE'];
  const isPremium = user?.subscriptionTier === 'PREMIUM';
  const credits = isPremium ? '∞' : user?.creditsRemaining ?? 0;

  const MENU_ITEMS = [
    {
      icon: 'diamond-outline' as const,
      label: 'Planes y precios',
      desc: 'Suscripción Premium — $20/mes',
      color: COLORS.primary,
      onPress: () => router.push('/planes'),
    },
    {
      icon: 'flash-outline' as const,
      label: 'Comprar consultas',
      desc: '10 consultas de estilo — $8',
      color: COLORS.warning,
      onPress: async () => {
        try {
          const { data } = await api.post('/subscriptions/buy-credits');
          if (data.url) await Linking.openURL(data.url);
        } catch {
          Toast.show({ type: 'error', text1: 'Error al procesar' });
        }
      },
    },
    {
      icon: 'color-palette-outline' as const,
      label: 'Mi estilo personal',
      desc: 'Actualiza tu perfil de estilo',
      color: COLORS.accent,
      onPress: () => router.push('/onboarding'),
    },
    {
      icon: 'log-out-outline' as const,
      label: 'Cerrar sesión',
      desc: 'Salir de tu cuenta',
      color: COLORS.error,
      onPress: handleLogout,
      danger: true,
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Hero del perfil */}
      <LinearGradient colors={['#0F172A', '#1E1B4B', '#1a2f4e']} style={styles.hero}>
        <View style={styles.heroContent}>
          {/* Avatar */}
          <View style={styles.avatarWrap}>
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
            ) : (
              <LinearGradient colors={[COLORS.primaryLight, COLORS.accent]} style={styles.avatar}>
                <Text style={styles.avatarInitial}>{user?.name?.charAt(0).toUpperCase()}</Text>
              </LinearGradient>
            )}
            <View style={[styles.planDot, { backgroundColor: plan.color }]} />
          </View>

          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>

          <View style={styles.badgesRow}>
            <LinearGradient colors={plan.gradient} style={styles.planBadge}>
              <Ionicons name={plan.icon} size={12} color="#fff" />
              <Text style={styles.planBadgeText}>{plan.label}</Text>
            </LinearGradient>
            {user?.stylePreferences && user.stylePreferences.length > 0 && (
              <View style={styles.styleBadge}>
                <Ionicons name="color-palette-outline" size={12} color="rgba(255,255,255,0.7)" />
                <Text style={styles.styleBadgeText}>
                  {user.stylePreferences.slice(0, 2).map(s => s.charAt(0) + s.slice(1).toLowerCase()).join(' · ')}
                </Text>
              </View>
            )}
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View>

          {/* Stats */}
          {statsLoading ? (
            <ActivityIndicator style={{ marginVertical: SPACING.xl }} color={COLORS.primary} />
          ) : (
            <View style={styles.statsRow}>
              {[
                { value: stats?.clothingCount || 0, label: 'Prendas', icon: 'shirt-outline' as const, color: COLORS.primary },
                { value: stats?.outfitCount || 0, label: 'Outfits', icon: 'sparkles-outline' as const, color: COLORS.accent },
                { value: credits, label: 'Créditos', icon: isPremium ? 'diamond-outline' as const : 'flash-outline' as const, color: isPremium ? COLORS.warning : COLORS.success },
              ].map(({ value, label, icon, color }) => (
                <View key={label} style={styles.statCard}>
                  <View style={[styles.statIconWrap, { backgroundColor: color + '18' }]}>
                    <Ionicons name={icon} size={18} color={color} />
                  </View>
                  <Text style={[styles.statValue, { color }]}>{value}</Text>
                  <Text style={styles.statLabel}>{label}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Banner Premium si es FREE */}
          {!isPremium && (
            <TouchableOpacity onPress={handleUpgrade} activeOpacity={0.9} style={styles.upgradeWrap}>
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.upgradeCard}>
                <View style={styles.upgradeLeft}>
                  <View style={styles.upgradeIconWrap}>
                    <Ionicons name="diamond" size={22} color="#F59E0B" />
                  </View>
                  <View>
                    <Text style={styles.upgradeTitle}>Actualiza a Premium</Text>
                    <Text style={styles.upgradeSub}>Looks ilimitados · Solo $20/mes</Text>
                  </View>
                </View>
                <View style={styles.upgradeArrow}>
                  <Ionicons name="arrow-forward" size={18} color={COLORS.primary} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* Menú */}
          <View style={styles.menuCard}>
            {MENU_ITEMS.map((item, index) => (
              <TouchableOpacity
                key={item.label}
                style={[styles.menuItem, index < MENU_ITEMS.length - 1 && styles.menuItemBorder]}
                onPress={item.onPress}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconWrap, { backgroundColor: item.color + '15' }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <View style={styles.menuItemContent}>
                  <Text style={[styles.menuLabel, item.danger && { color: item.color }]}>{item.label}</Text>
                  <Text style={styles.menuDesc}>{item.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Versión */}
          <Text style={styles.version}>Vesti v1.0.0</Text>

        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  hero: {
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: SPACING.xxl,
    paddingHorizontal: SPACING.xl,
  },
  heroContent: { alignItems: 'center' },

  avatarWrap: { position: 'relative', marginBottom: SPACING.md },
  avatar: { width: 90, height: 90, borderRadius: 45, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' },
  avatarInitial: { color: '#fff', fontSize: 38, fontWeight: '800' },
  planDot: { position: 'absolute', bottom: 2, right: 2, width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#1E1B4B' },

  userName: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: -0.3, marginBottom: 3 },
  userEmail: { fontSize: 14, color: 'rgba(255,255,255,0.55)', marginBottom: SPACING.md },
  badgesRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  planBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.full },
  planBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  styleBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.full },
  styleBadgeText: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.lg, paddingBottom: 100 },

  statsRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
  statCard: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.md, alignItems: 'center', gap: 5, ...SHADOWS.sm },
  statIconWrap: { width: 38, height: 38, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '900' },
  statLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },

  upgradeWrap: { marginBottom: SPACING.lg, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.colored },
  upgradeCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.lg },
  upgradeLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  upgradeIconWrap: { width: 44, height: 44, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  upgradeTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  upgradeSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  upgradeArrow: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },

  menuCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.sm, marginBottom: SPACING.lg },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: SPACING.lg, gap: SPACING.md },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  menuIconWrap: { width: 40, height: 40, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  menuItemContent: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  menuDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },

  version: { textAlign: 'center', fontSize: 12, color: COLORS.textMuted },
});
