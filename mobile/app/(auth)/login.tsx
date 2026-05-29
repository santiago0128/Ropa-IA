import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../stores/authStore';
import Toast from 'react-native-toast-message';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const login = useAuthStore((s) => s.login);

  const handleLogin = async () => {
    if (!email || !password) {
      Toast.show({ type: 'error', text1: 'Completa todos los campos' });
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      const user = useAuthStore.getState().user;
      if (user?.onboardingCompleted) {
        router.replace('/(tabs)/closet');
      } else {
        router.replace('/onboarding');
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Error al iniciar sesión';
      Toast.show({ type: 'error', text1: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#1E1B4B', '#312E81', '#4C1D95']} style={styles.gradient}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Logo animado */}
          <Animated.View style={styles.logoWrap}>
            <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.logoCircle}>
              <Ionicons name="shirt" size={36} color="#fff" />
            </LinearGradient>
            <Text style={styles.appName}>Vesti</Text>
            <Text style={styles.tagline}>Tu estilista personal</Text>
          </Animated.View>

          {/* Tarjeta del formulario */}
          <Animated.View style={styles.card}>
            <Text style={styles.cardTitle}>Bienvenido de nuevo</Text>
            <Text style={styles.cardSubtitle}>Inicia sesión para continuar</Text>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Email</Text>
              <View style={[styles.inputWrap, focusedField === 'email' && styles.inputWrapFocused]}>
                <Ionicons name="mail-outline" size={18} color={focusedField === 'email' ? COLORS.primary : COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="tu@email.com"
                  placeholderTextColor={COLORS.textMuted}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Contraseña</Text>
              <View style={[styles.inputWrap, focusedField === 'password' && styles.inputWrapFocused]}>
                <Ionicons name="lock-closed-outline" size={18} color={focusedField === 'password' ? COLORS.primary : COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.inputFlex]}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textMuted}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <Pressable onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.textMuted} />
                </Pressable>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.btnWrap, loading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
                {loading ? (
                  <View style={styles.btnRow}>
                    <Ionicons name="sync-outline" size={18} color="#fff" />
                    <Text style={styles.btnText}>Ingresando...</Text>
                  </View>
                ) : (
                  <View style={styles.btnRow}>
                    <Text style={styles.btnText}>Iniciar sesión</Text>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>¿No tienes cuenta? </Text>
              <Link href="/(auth)/register">
                <Text style={styles.link}>Crear cuenta</Text>
              </Link>
            </View>
          </Animated.View>

        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: SPACING.xl, paddingTop: Platform.OS === 'ios' ? 80 : 60 },

  logoWrap: { alignItems: 'center', marginBottom: SPACING.xxxl },
  logoCircle: { width: 76, height: 76, borderRadius: RADIUS.xl, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.md, ...SHADOWS.colored },
  appName: { fontSize: 36, fontWeight: '900', color: '#fff', letterSpacing: -1 },
  tagline: { fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 4 },

  card: {
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderRadius: RADIUS.xxl,
    padding: SPACING.xxl,
    ...SHADOWS.lg,
  },
  cardTitle: { ...TYPOGRAPHY.h3, color: COLORS.textPrimary, marginBottom: 4 },
  cardSubtitle: { ...TYPOGRAPHY.bodySmall, color: COLORS.textSecondary, marginBottom: SPACING.xl },

  fieldWrap: { marginBottom: SPACING.lg },
  fieldLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.bg, borderRadius: RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
  },
  inputWrapFocused: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  inputIcon: { marginRight: SPACING.sm },
  input: { flex: 1, height: 50, fontSize: 15, color: COLORS.textPrimary },
  inputFlex: { flex: 1 },
  eyeBtn: { padding: SPACING.sm },

  btnWrap: { marginTop: SPACING.md, borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.colored },
  btnDisabled: { opacity: 0.7 },
  btn: { padding: 17, alignItems: 'center', justifyContent: 'center' },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
  footerText: { color: COLORS.textSecondary, fontSize: 14 },
  link: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
});
