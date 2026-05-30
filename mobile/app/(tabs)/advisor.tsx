import { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, KeyboardAvoidingView, Platform, StatusBar,
  Animated, ActivityIndicator, Keyboard, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import api from '../../utils/api';
import { useAuthStore } from '../../stores/authStore';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../constants/theme';
import Toast from 'react-native-toast-message';
import { router } from 'expo-router';

interface AttachedImage {
  uri: string;
  base64: string;
  mimeType: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: AttachedImage[];
  ts: number;
}

const QUICK_PROMPTS = [
  { label: '¿Qué me falta en mi armario?', icon: '🔍' },
  { label: 'Quiero comprar algo nuevo', icon: '🛍️' },
  { label: 'Recomiéndame colores para mí', icon: '🎨' },
  { label: '¿Qué está de moda ahora?', icon: '✨' },
  { label: 'Tengo una cita, ¿qué me pongo?', icon: '❤️' },
  { label: 'Necesito un look de trabajo', icon: '💼' },
];

// ── Puntos animados de "escribiendo" ─────────────────────────────
function TypingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

  useEffect(() => {
    const anims = dots.map((dot, i) =>
      Animated.loop(Animated.sequence([
        Animated.timing(dot, { toValue: -6, duration: 280, delay: i * 140, useNativeDriver: true }),
        Animated.timing(dot, { toValue: 0, duration: 280, useNativeDriver: true }),
        Animated.delay(420),
      ]))
    );
    anims.forEach(a => a.start());
    return () => anims.forEach(a => a.stop());
  }, []);

  return (
    <View style={dotStyles.wrap}>
      {dots.map((dot, i) => (
        <Animated.View key={i} style={[dotStyles.dot, { transform: [{ translateY: dot }] }]} />
      ))}
    </View>
  );
}
const dotStyles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
});

// ── Burbuja de mensaje ────────────────────────────────────────────
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  const slideAnim = useRef(new Animated.Value(isUser ? 24 : -24)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 10, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 120, friction: 10, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[
      bStyles.row,
      isUser ? bStyles.rowUser : bStyles.rowAssistant,
      { opacity: fadeAnim, transform: [{ translateX: slideAnim }, { scale: scaleAnim }] },
    ]}>
      {!isUser && (
        <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={bStyles.avatar}>
          <Ionicons name="sparkles" size={14} color="#fff" />
        </LinearGradient>
      )}

      <View style={[bStyles.bubble, isUser ? bStyles.bubbleUser : bStyles.bubbleAssistant]}>
        {/* Imágenes adjuntas del usuario */}
        {isUser && message.images && message.images.length > 0 && (
          <View style={bStyles.imagesWrap}>
            {message.images.map((img, i) => (
              <Image key={i} source={{ uri: img.uri }} style={bStyles.attachedImg} />
            ))}
          </View>
        )}

        {isUser ? (
          <LinearGradient
            colors={[COLORS.primary, COLORS.accent]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={bStyles.bubbleGradient}
          >
            {message.content ? <Text style={bStyles.textUser}>{message.content}</Text> : null}
          </LinearGradient>
        ) : (
          <Text style={bStyles.textAssistant}>{message.content}</Text>
        )}
      </View>
    </Animated.View>
  );
}

const bStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: SPACING.sm, paddingHorizontal: SPACING.lg },
  rowUser: { justifyContent: 'flex-end' },
  rowAssistant: { justifyContent: 'flex-start', gap: SPACING.sm },
  avatar: { width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  bubble: { maxWidth: '78%', borderRadius: RADIUS.xl, overflow: 'hidden' },
  bubbleUser: {},
  bubbleAssistant: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  imagesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 4 },
  attachedImg: { width: 140, height: 140, borderRadius: RADIUS.lg },
  bubbleGradient: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  textUser: { color: '#fff', fontSize: 15, lineHeight: 22, fontWeight: '500' },
  textAssistant: { color: COLORS.textPrimary, fontSize: 15, lineHeight: 23, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
});

// ── Pantalla principal ────────────────────────────────────────────
export default function AdvisorScreen() {
  const { user, updateUser } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showQuickPrompts, setShowQuickPrompts] = useState(true);
  const [pendingImages, setPendingImages] = useState<AttachedImage[]>([]);
  const [pickingImage, setPickingImage] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const headerAnim = useRef(new Animated.Value(0)).current;
  const inputBarAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(inputBarAnim, { toValue: 1, tension: 80, friction: 10, delay: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 120);
  }, []);

  const pickImage = async () => {
    if (pickingImage) return;
    setPickingImage(true);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 3,
        quality: 0.6,
        base64: false,
      });

      if (result.canceled) return;

      const newImages: AttachedImage[] = [];
      for (const asset of result.assets) {
        const base64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.Base64 });
        const ext = asset.uri.split('.').pop()?.toLowerCase() || 'jpg';
        const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';
        newImages.push({ uri: asset.uri, base64, mimeType });
      }
      setPendingImages(prev => [...prev, ...newImages].slice(0, 3));
    } finally {
      setPickingImage(false);
    }
  };

  const removeImage = (index: number) => {
    setPendingImages(prev => prev.filter((_, i) => i !== index));
  };

  const sendMessage = useCallback(async (text: string, overrideImages?: AttachedImage[]) => {
    const trimmed = text.trim();
    const imgs = overrideImages ?? pendingImages;
    if (!trimmed && imgs.length === 0) return;
    if (loading) return;

    setShowQuickPrompts(false);
    setInput('');
    setPendingImages([]);
    Keyboard.dismiss();

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmed,
      images: imgs.length > 0 ? imgs : undefined,
      ts: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    scrollToBottom();

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const { data } = await api.post('/advisor/chat', {
        message: trimmed,
        history,
        images: imgs.map(img => ({ base64: img.base64, mimeType: img.mimeType })),
      });

      if (data.creditsRemaining !== null && data.creditsRemaining !== undefined) {
        updateUser({ creditsRemaining: data.creditsRemaining });
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.reply,
        ts: Date.now(),
      }]);
      scrollToBottom();
    } catch (err: any) {
      const code = err.response?.data?.code;
      if (code === 'NO_CREDITS') {
        Toast.show({
          type: 'error',
          text1: 'Sin consultas disponibles',
          text2: 'Toca aquí para comprar más o suscribirte',
          onPress: () => router.push('/planes'),
          visibilityTime: 5000,
        });
        // Quitar el mensaje del usuario que acabamos de agregar
        setMessages(prev => prev.slice(0, -1));
      } else {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'Lo siento, tuve un problema. ¿Puedes intentarlo de nuevo?',
          ts: Date.now(),
        }]);
      }
    } finally {
      setLoading(false);
    }
  }, [messages, loading, pendingImages]);

  const firstName = user?.name?.split(' ')[0] || 'tú';
  const isPremium = user?.subscriptionTier === 'PREMIUM';
  const credits = isPremium ? '∞' : user?.creditsRemaining ?? 0;
  const canSend = (input.trim().length > 0 || pendingImages.length > 0) && !loading;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <LinearGradient colors={['#0F172A', '#1E1B4B', '#312E81']} style={styles.header}>
        <Animated.View style={[styles.headerContent, { opacity: headerAnim }]}>
          <View style={styles.headerLeft}>
            <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.headerAvatar}>
              <Ionicons name="sparkles" size={22} color="#fff" />
            </LinearGradient>
            <View>
              <Text style={styles.headerTitle}>Asesor de Moda</Text>
              <View style={styles.statusRow}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Vesti · con acceso a tu armario</Text>
              </View>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={() => router.push('/planes')}
              style={[styles.creditsChip, isPremium && styles.creditsChipPremium]}
            >
              <Ionicons name={isPremium ? 'diamond' : 'flash'} size={13} color={isPremium ? '#F59E0B' : COLORS.primaryLight} />
              <Text style={[styles.creditsText, isPremium && styles.creditsTextPremium]}>{credits}</Text>
            </TouchableOpacity>
            {messages.length > 0 && (
              <TouchableOpacity onPress={() => { setMessages([]); setShowQuickPrompts(true); }} style={styles.clearBtn}>
                <Ionicons name="trash-outline" size={18} color="rgba(255,255,255,0.45)" />
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </LinearGradient>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
          ListHeaderComponent={messages.length === 0 ? (
            <View style={styles.welcomeWrap}>
              <LinearGradient colors={[COLORS.primary + '18', COLORS.accent + '12']} style={styles.welcomeCard}>
                <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.welcomeIcon}>
                  <Ionicons name="sparkles" size={32} color="#fff" />
                </LinearGradient>
                <Text style={styles.welcomeTitle}>Hola, {firstName} 👋</Text>
                <Text style={styles.welcomeText}>
                  Soy tu asesor de moda personal.{'\n'}
                  Conozco tu armario y tu estilo.{'\n\n'}
                  Puedes preguntarme cualquier cosa o{' '}
                  <Text style={styles.welcomeHighlight}>adjuntar una foto de una prenda</Text>
                  {' '}para que te diga si vale la pena comprarla.
                </Text>
              </LinearGradient>

              {showQuickPrompts && (
                <View style={styles.quickWrap}>
                  <Text style={styles.quickTitle}>¿Por dónde empezamos?</Text>
                  {QUICK_PROMPTS.map((p) => (
                    <TouchableOpacity
                      key={p.label}
                      style={styles.quickBtn}
                      onPress={() => sendMessage(p.label)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.quickIcon}>{p.icon}</Text>
                      <Text style={styles.quickText}>{p.label}</Text>
                      <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ) : null}
          ListFooterComponent={loading ? (
            <View style={styles.typingRow}>
              <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={bStyles.avatar}>
                <Ionicons name="sparkles" size={14} color="#fff" />
              </LinearGradient>
              <View style={styles.typingBubble}>
                <TypingDots />
              </View>
            </View>
          ) : null}
        />

        {/* Preview de imágenes adjuntas */}
        {pendingImages.length > 0 && (
          <View style={styles.previewBar}>
            <View style={styles.previewScroll}>
              {pendingImages.map((img, i) => (
                <View key={i} style={styles.previewWrap}>
                  <Image source={{ uri: img.uri }} style={styles.previewImg} />
                  <TouchableOpacity style={styles.previewRemove} onPress={() => removeImage(i)}>
                    <Ionicons name="close-circle" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
            <Text style={styles.previewHint}>
              {pendingImages.length === 1 ? '1 imagen adjunta' : `${pendingImages.length} imágenes adjuntas`}
              {' '}· El asesor la analizará con tu armario
            </Text>
          </View>
        )}

        {/* Barra de input */}
        <Animated.View style={[
          styles.inputBar,
          { opacity: inputBarAnim, transform: [{ translateY: inputBarAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] },
        ]}>
          <View style={styles.inputRow}>
            {/* Botón adjuntar imagen */}
            <TouchableOpacity
              style={[styles.attachBtn, pickingImage && styles.attachBtnLoading]}
              onPress={pickImage}
              disabled={pickingImage || pendingImages.length >= 3}
              activeOpacity={0.75}
            >
              {pickingImage ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Ionicons
                  name="image-outline"
                  size={22}
                  color={pendingImages.length >= 3 ? COLORS.textMuted : COLORS.primary}
                />
              )}
            </TouchableOpacity>

            {/* Input de texto */}
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                value={input}
                onChangeText={setInput}
                placeholder={pendingImages.length > 0 ? 'Agrega un comentario (opcional)...' : 'Pregúntame lo que quieras...'}
                placeholderTextColor={COLORS.textMuted}
                multiline
                maxLength={500}
              />
            </View>

            {/* Botón enviar */}
            <TouchableOpacity
              style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
              onPress={() => sendMessage(input)}
              disabled={!canSend}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={canSend ? [COLORS.primary, COLORS.accent] : [COLORS.border, COLORS.border]}
                style={styles.sendGradient}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="send" size={17} color={canSend ? '#fff' : COLORS.textMuted} />
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <Text style={styles.disclaimer}>Tiene acceso a tu armario · Las imágenes se analizan al instante</Text>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },

  header: { paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: SPACING.lg, paddingHorizontal: SPACING.xl },
  headerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  headerAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.success },
  statusText: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  creditsChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.full },
  creditsChipPremium: { backgroundColor: 'rgba(245,158,11,0.2)' },
  creditsText: { color: COLORS.primaryLight, fontWeight: '700', fontSize: 13 },
  creditsTextPremium: { color: '#F59E0B' },
  clearBtn: { padding: SPACING.sm },

  messagesList: { paddingVertical: SPACING.lg, paddingBottom: SPACING.md, flexGrow: 1 },

  welcomeWrap: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  welcomeCard: { borderRadius: RADIUS.xxl, padding: SPACING.xl, alignItems: 'center', marginBottom: SPACING.xl, borderWidth: 1, borderColor: COLORS.primary + '25' },
  welcomeIcon: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.lg },
  welcomeTitle: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  welcomeText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
  welcomeHighlight: { color: COLORS.primary, fontWeight: '700' },

  quickWrap: { marginBottom: SPACING.lg },
  quickTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, marginBottom: SPACING.md, textTransform: 'uppercase', letterSpacing: 0.5 },
  quickBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm, borderWidth: 1.5, borderColor: COLORS.border, ...SHADOWS.sm },
  quickIcon: { fontSize: 20 },
  quickText: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '600', flex: 1 },

  typingRow: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm, paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm },
  typingBubble: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },

  // Preview de imágenes adjuntas
  previewBar: { backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.sm },
  previewScroll: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  previewWrap: { position: 'relative' },
  previewImg: { width: 72, height: 72, borderRadius: RADIUS.md, borderWidth: 2, borderColor: COLORS.primary + '40' },
  previewRemove: { position: 'absolute', top: -8, right: -8 },
  previewHint: { fontSize: 11, color: COLORS.textMuted, fontStyle: 'italic' },

  // Input bar
  inputBar: { backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingHorizontal: SPACING.md, paddingTop: SPACING.md, paddingBottom: Platform.OS === 'ios' ? 32 : SPACING.lg },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm },
  attachBtn: { width: 44, height: 44, borderRadius: RADIUS.md, backgroundColor: COLORS.primarySoft, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.primary + '40' },
  attachBtnLoading: { opacity: 0.6 },
  inputWrap: { flex: 1, backgroundColor: COLORS.bg, borderRadius: RADIUS.xl, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, minHeight: 44, justifyContent: 'center' },
  input: { fontSize: 15, color: COLORS.textPrimary, maxHeight: 100, lineHeight: 22 },
  sendBtn: { width: 44, height: 44 },
  sendBtnDisabled: { opacity: 0.5 },
  sendGradient: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  disclaimer: { fontSize: 10, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.sm },
});
