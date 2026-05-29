import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Linking, Platform, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuthStore } from '../stores/authStore';
import api from '../utils/api';
import Toast from 'react-native-toast-message';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';

const PLAN_FEATURES = {
  FREE: [
    { icon: 'checkmark-circle' as const, text: '5 consultas de estilo', ok: true },
    { icon: 'checkmark-circle' as const, text: 'Hasta 10 prendas', ok: true },
    { icon: 'close-circle' as const, text: 'Análisis visual de fotos', ok: false },
    { icon: 'close-circle' as const, text: 'Recomendaciones por perfil', ok: false },
    { icon: 'close-circle' as const, text: 'Prendas ilimitadas', ok: false },
    { icon: 'close-circle' as const, text: 'Looks ilimitados', ok: false },
  ],
  PREMIUM: [
    { icon: 'checkmark-circle' as const, text: 'Looks ilimitados', ok: true },
    { icon: 'checkmark-circle' as const, text: 'Prendas ilimitadas', ok: true },
    { icon: 'checkmark-circle' as const, text: 'Análisis visual de fotos', ok: true },
    { icon: 'checkmark-circle' as const, text: 'Recomendaciones por perfil personal', ok: true },
    { icon: 'checkmark-circle' as const, text: 'Estilo adaptado a tu edad y género', ok: true },
    { icon: 'checkmark-circle' as const, text: 'Historial y estadísticas completas', ok: true },
  ],
};

export default function PlanesScreen() {
  const { user } = useAuthStore();
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [loadingCredits, setLoadingCredits] = useState(false);
  const isPremium = user?.subscriptionTier === 'PREMIUM';
  const isDemo = (user as any)?.isDemo;

  const handlePremium = async () => {
    setLoadingCheckout(true);
    try {
      const { data } = await api.post('/subscriptions/checkout', {
        plan: 'PREMIUM',
        successUrl: 'appropa://subscription/success',
        cancelUrl: 'appropa://subscription/cancel',
      });
      if (data.url) {
        await Linking.openURL(data.url);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Error al abrir el checkout';
      Toast.show({ type: 'error', text1: msg, visibilityTime: 4000 });
    } finally {
      setLoadingCheckout(false);
    }
  };

  const handleCredits = async () => {
    setLoadingCredits(true);
    try {
      const { data } = await api.post('/subscriptions/buy-credits');
      if (data.url) {
        await Linking.openURL(data.url);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Error al procesar';
      Toast.show({ type: 'error', text1: msg, visibilityTime: 4000 });
    } finally {
      setLoadingCredits(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={['#0F172A', '#1E1B4B']} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Planes y Precios</Text>
          <Text style={styles.headerSub}>Elige el plan que mejor te quede</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Banner usuario demo */}
        {isDemo && (
          <View style={styles.demoBanner}>
            <Ionicons name="shield-checkmark" size={20} color={COLORS.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.demoBannerTitle}>Cuenta de demostración</Text>
              <Text style={styles.demoBannerText}>Tienes acceso Premium ilimitado. Esta cuenta es solo para pruebas.</Text>
            </View>
          </View>
        )}

        {/* Plan FREE */}
        <View>
          <View style={[styles.planCard, isPremium && styles.planCardDim]}>
            <View style={styles.planHeader}>
              <View style={styles.planIconWrap}>
                <Ionicons name="person-circle-outline" size={28} color={COLORS.textSecondary} />
              </View>
              <View style={styles.planTitleWrap}>
                <Text style={styles.planName}>Gratuito</Text>
                {!isPremium && <View style={styles.currentBadge}><Text style={styles.currentBadgeText}>Tu plan actual</Text></View>}
              </View>
              <View style={styles.priceWrap}>
                <Text style={styles.price}>$0</Text>
                <Text style={styles.pricePeriod}>/mes</Text>
              </View>
            </View>
            <View style={styles.featureList}>
              {PLAN_FEATURES.FREE.map((f, i) => (
                <View key={i} style={styles.featureRow}>
                  <Ionicons name={f.icon} size={16} color={f.ok ? COLORS.success : COLORS.textMuted} />
                  <Text style={[styles.featureText, !f.ok && styles.featureTextDim]}>{f.text}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Plan PREMIUM */}
        <View>
          <View style={styles.premiumCardWrap}>
            {/* Badge popular */}
            <View style={styles.popularBadge}>
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.popularBadgeGrad}>
                <Ionicons name="star" size={12} color="#fff" />
                <Text style={styles.popularBadgeText}>Más popular</Text>
              </LinearGradient>
            </View>

            <LinearGradient colors={['#1E1B4B', '#1a2f4e']} style={styles.premiumCard}>
              <View style={styles.planHeader}>
                <View style={[styles.planIconWrap, styles.planIconWrapDark]}>
                  <Ionicons name="diamond" size={26} color="#F59E0B" />
                </View>
                <View style={styles.planTitleWrap}>
                  <Text style={[styles.planName, { color: '#fff' }]}>Premium</Text>
                  {isPremium && <View style={[styles.currentBadge, { backgroundColor: '#F59E0B' }]}><Text style={styles.currentBadgeText}>Activo ✓</Text></View>}
                </View>
                <View style={styles.priceWrap}>
                  <Text style={[styles.price, { color: '#F59E0B' }]}>$20</Text>
                  <Text style={[styles.pricePeriod, { color: 'rgba(255,255,255,0.5)' }]}>/mes</Text>
                </View>
              </View>

              <View style={styles.featureList}>
                {PLAN_FEATURES.PREMIUM.map((f, i) => (
                  <View key={i} style={styles.featureRow}>
                    <Ionicons name={f.icon} size={16} color="#10B981" />
                    <Text style={[styles.featureText, { color: 'rgba(255,255,255,0.85)' }]}>{f.text}</Text>
                  </View>
                ))}
              </View>

              {!isPremium && (
                <TouchableOpacity
                  style={styles.premiumBtnWrap}
                  onPress={handlePremium}
                  disabled={loadingCheckout}
                  activeOpacity={0.85}
                >
                  <LinearGradient colors={[COLORS.primary, COLORS.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.premiumBtn}>
                    {loadingCheckout ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <View style={styles.btnRow}>
                        <Text style={styles.premiumBtnText}>Suscribirme ahora</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </LinearGradient>
          </View>
        </View>

        {/* Pack de créditos */}
        <View>
          <View style={styles.creditsCard}>
            <LinearGradient colors={[COLORS.primarySoft, COLORS.accentSoft]} style={styles.creditsCardGrad}>
              <View style={styles.creditsHeader}>
                <View style={styles.creditsIconWrap}>
                  <Ionicons name="flash" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.creditsTitleWrap}>
                  <Text style={styles.creditsTitle}>Pack de consultas</Text>
                  <Text style={styles.creditsSub}>Ideal para usuarios ocasionales</Text>
                </View>
                <View style={styles.priceWrap}>
                  <Text style={[styles.price, { color: COLORS.primary }]}>$8</Text>
                </View>
              </View>

              <View style={styles.creditsDetail}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.primary} />
                <Text style={styles.creditsDetailText}>10 consultas de estilo sin caducidad</Text>
              </View>
              <View style={styles.creditsDetail}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.primary} />
                <Text style={styles.creditsDetailText}>Análisis visual incluido por consulta</Text>
              </View>
              <View style={styles.creditsDetail}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.primary} />
                <Text style={styles.creditsDetailText}>Compatible con plan gratuito</Text>
              </View>

              <TouchableOpacity
                style={styles.creditsBtnWrap}
                onPress={handleCredits}
                disabled={loadingCredits}
                activeOpacity={0.85}
              >
                <LinearGradient colors={[COLORS.primary, COLORS.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.creditsBtn}>
                  {loadingCredits ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <View style={styles.btnRow}>
                      <Ionicons name="flash" size={16} color="#fff" />
                      <Text style={styles.creditsBtnText}>Comprar 10 consultas — $8</Text>
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        </View>

        {/* Garantía */}
        <View style={styles.guarantee}>
          <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.textMuted} />
          <Text style={styles.guaranteeText}>Cancela cuando quieras · Sin compromisos · Pago seguro con Stripe</Text>
        </View>

      </ScrollView>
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
  backBtn: { marginBottom: SPACING.lg },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.3, marginBottom: 4 },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.lg, paddingBottom: 60 },

  demoBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md,
    backgroundColor: COLORS.successSoft, borderRadius: RADIUS.lg,
    padding: SPACING.lg, marginBottom: SPACING.lg,
    borderWidth: 1, borderColor: COLORS.success + '40',
  },
  demoBannerTitle: { fontSize: 14, fontWeight: '700', color: COLORS.success, marginBottom: 2 },
  demoBannerText: { fontSize: 12, color: COLORS.success + 'CC', lineHeight: 17 },

  planCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.xl, marginBottom: SPACING.lg, borderWidth: 1.5, borderColor: COLORS.border, ...SHADOWS.sm },
  planCardDim: { opacity: 0.6 },

  planHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xl },
  planIconWrap: { width: 48, height: 48, borderRadius: RADIUS.md, backgroundColor: COLORS.borderLight, justifyContent: 'center', alignItems: 'center', marginRight: SPACING.md },
  planIconWrapDark: { backgroundColor: 'rgba(255,255,255,0.1)' },
  planTitleWrap: { flex: 1 },
  planName: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  currentBadge: { backgroundColor: COLORS.successSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.full, alignSelf: 'flex-start', marginTop: 3 },
  currentBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  priceWrap: { flexDirection: 'row', alignItems: 'flex-end' },
  price: { fontSize: 28, fontWeight: '900', color: COLORS.textPrimary, lineHeight: 34 },
  pricePeriod: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4, marginLeft: 2 },

  featureList: { gap: SPACING.sm },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  featureText: { fontSize: 14, color: COLORS.textSecondary, flex: 1 },
  featureTextDim: { color: COLORS.textMuted, textDecorationLine: 'line-through' },

  premiumCardWrap: { marginBottom: SPACING.lg, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.dark },
  popularBadge: { alignSelf: 'flex-end', marginBottom: -1, marginRight: SPACING.xl },
  popularBadgeGrad: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderTopLeftRadius: RADIUS.sm, borderTopRightRadius: RADIUS.sm },
  popularBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  premiumCard: { padding: SPACING.xl },

  premiumBtnWrap: { marginTop: SPACING.xl, borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.colored },
  premiumBtn: { padding: 16, alignItems: 'center' },
  premiumBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  creditsCard: { marginBottom: SPACING.lg, borderRadius: RADIUS.xl, overflow: 'hidden', borderWidth: 1.5, borderColor: COLORS.primaryMid, ...SHADOWS.sm },
  creditsCardGrad: { padding: SPACING.xl },
  creditsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg },
  creditsIconWrap: { width: 48, height: 48, borderRadius: RADIUS.md, backgroundColor: COLORS.primarySoft, justifyContent: 'center', alignItems: 'center', marginRight: SPACING.md },
  creditsTitleWrap: { flex: 1 },
  creditsTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  creditsSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  creditsDetail: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: 8 },
  creditsDetailText: { fontSize: 13, color: COLORS.textSecondary },
  creditsBtnWrap: { marginTop: SPACING.lg, borderRadius: RADIUS.md, overflow: 'hidden', ...SHADOWS.colored },
  creditsBtn: { padding: 14, alignItems: 'center' },
  creditsBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  guarantee: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SPACING.sm, paddingBottom: SPACING.xl },
  guaranteeText: { flex: 1, fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
});
