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

type InputFieldProps = {
  icon: any;
  label: string;
  field: string;
  focusedField: string | null;
  onFocus: (field: string) => void;
  onBlur: () => void;
  [key: string]: any;
};

const InputField = ({ icon, label, field, focusedField, onFocus, onBlur, ...props }: InputFieldProps) => (
  <View style={styles.fieldWrap}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={[styles.inputWrap, focusedField === field && styles.inputWrapFocused]}>
      <Ionicons name={icon} size={18} color={focusedField === field ? COLORS.primary : COLORS.textMuted} style={styles.inputIcon} />
      <TextInput
        style={styles.input}
        placeholderTextColor={COLORS.textMuted}
        onFocus={() => onFocus(field)}
        onBlur={onBlur}
        {...props}
      />
    </View>
  </View>
);

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const register = useAuthStore((s) => s.register);

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Toast.show({ type: 'error', text1: 'Completa todos los campos' });
      return;
    }
    if (password.length < 8) {
      Toast.show({ type: 'error', text1: 'La contraseña debe tener al menos 8 caracteres' });
      return;
    }
    setLoading(true);
    try {
      await register(email.trim().toLowerCase(), password, name.trim());
      router.replace('/onboarding');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Error al registrarse';
      Toast.show({ type: 'error', text1: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#1E1B4B', '#312E81', '#4C1D95']} style={styles.gradient}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          <Animated.View style={styles.header}>
            <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.logoCircle}>
              <Ionicons name="sparkles" size={32} color="#fff" />
            </LinearGradient>
            <Text style={styles.title}>Crea tu cuenta</Text>
            <Text style={styles.subtitle}>Empieza a organizar tu armario</Text>
          </Animated.View>

          <Animated.View style={styles.card}>

            <InputField
              icon="person-outline"
              label="Nombre"
              field="name"
              focusedField={focusedField}
              onFocus={setFocusedField}
              onBlur={() => setFocusedField(null)}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              placeholder="Tu nombre"
            />

            <InputField
              icon="mail-outline"
              label="Email"
              field="email"
              focusedField={focusedField}
              onFocus={setFocusedField}
              onBlur={() => setFocusedField(null)}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="tu@email.com"
            />

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Contraseña</Text>
              <View style={[styles.inputWrap, focusedField === 'password' && styles.inputWrapFocused]}>
                <Ionicons name="lock-closed-outline" size={18} color={focusedField === 'password' ? COLORS.primary : COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.inputFlex]}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  placeholder="Mínimo 8 caracteres"
                  placeholderTextColor={COLORS.textMuted}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <Pressable onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.textMuted} />
                </Pressable>
              </View>
            </View>

            {/* Beneficios */}
            <View style={styles.perksRow}>
              {['IA generativa', 'Outfits ilimitados*', 'Análisis visual'].map((p) => (
                <View key={p} style={styles.perk}>
                  <Ionicons name="checkmark-circle" size={14} color={COLORS.primary} />
                  <Text style={styles.perkText}>{p}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.btnWrap, loading && styles.btnDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
                <View style={styles.btnRow}>
                  {loading
                    ? <><Ionicons name="sync-outline" size={18} color="#fff" /><Text style={styles.btnText}>Creando cuenta...</Text></>
                    : <><Text style={styles.btnText}>Crear cuenta gratis</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></>
                  }
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>¿Ya tienes cuenta? </Text>
              <Link href="/(auth)/login">
                <Text style={styles.link}>Iniciar sesión</Text>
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

  header: { alignItems: 'center', marginBottom: SPACING.xxl },
  logoCircle: { width: 68, height: 68, borderRadius: RADIUS.xl, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.md, ...SHADOWS.colored },
  title: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 4, textAlign: 'center' },

  card: { backgroundColor: 'rgba(255,255,255,0.98)', borderRadius: RADIUS.xxl, padding: SPACING.xxl, ...SHADOWS.lg },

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

  perksRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: SPACING.lg },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primarySoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.full },
  perkText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },

  btnWrap: { borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.colored },
  btnDisabled: { opacity: 0.7 },
  btn: { padding: 17, alignItems: 'center', justifyContent: 'center' },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
  footerText: { color: COLORS.textSecondary, fontSize: 14 },
  link: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
});
