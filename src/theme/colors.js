// src/theme/colors.js
import { Platform } from 'react-native';

export const Colors = {
  bg: '#0B0F19', // Slightly deeper modern background
  surface: '#121825', // Clean, less GitHub-gray surface
  surfaceVariant: '#1A2333', // Sleeker elevated background
  border: '#2A364F', // Distinct cybersecurity steel-blue border
  borderLight: '#3D4D6F',

  textPrimary: '#F0F4FC',
  textSecondary: '#C5D1E8',
  textMuted: '#8E9EB8',
  textDim: '#5B6C8C',

  accent: '#8AE300', // Lime green matching the custom HuntKit logo
  purple: '#B55FE6', // More vibrant purple
  green: '#10B981',
  amber: '#F59E0B',
  red: '#EF4444',
  orange: '#F97316',
  blue: '#3B82F6',

  severity: {
    Critical: '#EF4444',
    High: '#F97316',
    Medium: '#F59E0B',
    Low: '#3B82F6',
    Info: '#6B7280',
  },

  platform: {
    Bugcrowd: '#F26722',
    HackerOne: '#25A162',
    Intigriti: '#6C47FF',
    YesWeHack: '#00B4D8',
    Private: '#8B949E',
  },

  status: {
    Active: '#8AE300',
    Paused: '#F59E0B',
    Submitted: '#B55FE6',
    Rewarded: '#10B981',
    Closed: '#6B7280',
  },
};

export const Typography = {
  xs: 9,
  sm: 11,
  base: 13,
  md: 15,
  lg: 18,
  xl: 22,
  fontFamily: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'sans-serif',
  }),
  fontFamilyBold: Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: 'sans-serif-medium',
  }),
  mono: Platform.select({
    ios: 'Courier New',
    android: 'monospace',
    default: 'monospace',
  }),
};

