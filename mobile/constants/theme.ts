import type { ViewStyle } from 'react-native';

// --- Colors ---
export const Colors = {
  // Primary Teal
  primary: '#2BA8A2',
  primaryLight: '#3CC4BD',
  primaryDark: '#1E8C86',
  primaryBG: '#E8F6F5',

  // Accent Gold
  accent: '#FFD23F',
  accentLight: '#FFE47A',
  accentDark: '#E6B800',

  // Coral
  coral: '#EF6C4A',
  coralLight: '#FF8A6A',
  coralDark: '#D45233',

  // Neutral
  cream: '#FFF8E7',
  skyBlue: '#5DADE2',

  // Surface
  surfaceBase: '#EFF8F7',
  surfaceCard: '#FFFFFF',

  // Semantic
  success: '#27AE60',
  error: '#E74C3C',

  // Text
  textDark: '#1A2C2B',
  textMid: '#4A6867',
  textLight: '#FFFFFF',
} as const;

// --- Spacing (1 rpx = 1 pt; base unit 8pt) ---
export const Spacing = {
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
  xl: 48,
} as const;

// --- Border Radius ---
export const Radius = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  round: 9999,
} as const;

// --- Typography (font sizes halved from rpx per research.md Decision 4) ---
export const FontSize = {
  display: 36, // 72rpx → 36pt
  h1: 24,      // 48rpx → 24pt
  h2: 18,      // 36rpx → 18pt
  h3: 16,      // 32rpx → 16pt
  body: 14,    // 28rpx → 14pt
  sm: 12,      // 24rpx → 12pt
  xs: 10,      // 20rpx → 10pt
} as const;

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  bold: '700' as const,
  extraBold: '800' as const,
};

// --- Shadows (colored glow system from DESIGN.md) ---
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  } satisfies ViewStyle,

  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  } satisfies ViewStyle,

  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  } satisfies ViewStyle,

  card: {
    shadowColor: '#2BA8A2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    elevation: 4,
  } satisfies ViewStyle,

  coralGlow: {
    shadowColor: '#EF6C4A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  } satisfies ViewStyle,

  tealGlow: {
    shadowColor: '#2BA8A2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 10,
    elevation: 6,
  } satisfies ViewStyle,

  accentGlow: {
    shadowColor: '#FFD23F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.40,
    shadowRadius: 10,
    elevation: 6,
  } satisfies ViewStyle,

  skyGlow: {
    shadowColor: '#5DADE2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 8,
    elevation: 4,
  } satisfies ViewStyle,

  focus: {
    shadowColor: '#2BA8A2',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  } satisfies ViewStyle,
} as const;

// Minimum touch target (72pt per DESIGN.md)
export const TouchTarget = { minHeight: 72 } as const;
