export const COLORS = {
  // Brand — Indigo profundo + Teal como acento neutro (sin rosa)
  primary: '#4F46E5',
  primaryLight: '#6366F1',
  primaryDark: '#3730A3',
  primarySoft: '#EEF2FF',
  primaryMid: '#C7D2FE',

  // Accent neutro: teal/cyan — universal, sofisticado
  accent: '#0D9488',
  accentLight: '#14B8A6',
  accentSoft: '#CCFBF1',

  // Gradientes
  gradientPrimary: ['#4F46E5', '#0D9488'] as [string, string],
  gradientDark: ['#1E1B4B', '#1E3A5F'] as [string, string],
  gradientCard: ['#EEF2FF', '#F0FDFA'] as [string, string],

  // Neutros
  white: '#FFFFFF',
  black: '#000000',
  bg: '#F8FAFC',
  bgDark: '#0F172A',
  surface: '#FFFFFF',
  surfaceElevated: '#F1F5F9',

  // Texto
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',

  // Semánticos
  success: '#10B981',
  successSoft: '#D1FAE5',
  error: '#EF4444',
  errorSoft: '#FEE2E2',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  info: '#3B82F6',
  infoSoft: '#EFF6FF',

  // Bordes
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderFocus: '#4F46E5',

  // Tab bar dark
  tabBg: '#0F172A',
  tabActive: '#6366F1',
  tabInactive: '#64748B',
};

export const TYPOGRAPHY = {
  h1: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 26, fontWeight: '800' as const, letterSpacing: -0.3 },
  h3: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.2 },
  h4: { fontSize: 18, fontWeight: '700' as const },
  h5: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodySmall: { fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
  caption: { fontSize: 11, fontWeight: '500' as const },
  label: { fontSize: 13, fontWeight: '600' as const, letterSpacing: 0.3 },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 16,
    elevation: 4,
  },
  lg: {
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  colored: {
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.30,
    shadowRadius: 16,
    elevation: 10,
  },
  dark: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 12,
  },
};
