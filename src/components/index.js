// src/components/index.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Typography } from '../theme/colors';

// ─── SeverityBadge ────────────────────────────────────────────────────────────
export const SeverityBadge = ({ severity, small }) => {
  const color = Colors.severity[severity] || Colors.textDim;
  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: color + '15' }]}>
      <Text style={[styles.badgeText, { color, fontSize: small ? 8 : 10 }]}>{severity}</Text>
    </View>
  );
};

// ─── StatusBadge ─────────────────────────────────────────────────────────────
export const StatusBadge = ({ status }) => {
  const color = Colors.status[status] || Colors.textMuted;
  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: color + '15' }]}>
      <Text style={[styles.badgeText, { color }]}>{status}</Text>
    </View>
  );
};

// ─── PlatformBadge ───────────────────────────────────────────────────────────
export const PlatformBadge = ({ platform }) => {
  const color = Colors.platform[platform] || Colors.textMuted;
  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: color + '15' }]}>
      <Text style={[styles.badgeText, { color }]}>{platform}</Text>
    </View>
  );
};

// ─── ProgressBar ─────────────────────────────────────────────────────────────
export const ProgressBar = ({ progress, color = Colors.accent, height = 5 }) => (
  <View style={[styles.progressTrack, { height, borderRadius: height / 2 }]}>
    <View style={[styles.progressFill, {
      width: `${Math.round(Math.min(progress, 1) * 100)}%`,
      height, borderRadius: height / 2, backgroundColor: color
    }]} />
  </View>
);

// ─── StatCard ────────────────────────────────────────────────────────────────
export const StatCard = ({ label, value, color = Colors.accent, style }) => (
  <View style={[styles.statCard, style]}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
  </View>
);

// ─── SectionHeader ───────────────────────────────────────────────────────────
export const SectionHeader = ({ title }) => (
  <Text style={styles.sectionHeader}>{title.toUpperCase()}</Text>
);

// ─── MethodTag ───────────────────────────────────────────────────────────────
export const MethodTag = ({ method }) => (
  <View style={styles.methodTag}>
    <Text style={styles.methodText}>{method}</Text>
  </View>
);

// ─── EmptyState ──────────────────────────────────────────────────────────────
export const EmptyState = ({ emoji, title, subtitle }) => (
  <View style={styles.emptyState}>
    <Text style={{ fontSize: 48, marginBottom: 8 }}>{emoji}</Text>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptySubtitle}>{subtitle}</Text>
  </View>
);

// ─── Card wrapper ────────────────────────────────────────────────────────────
export const Card = ({ children, style, onPress }) => {
  if (onPress) return (
    <TouchableOpacity onPress={onPress} style={[styles.card, style]} activeOpacity={0.82}>
      {children}
    </TouchableOpacity>
  );
  return <View style={[styles.card, style]}>{children}</View>;
};

// ─── Chip ─────────────────────────────────────────────────────────────────────
export const Chip = ({ label, selected, color = Colors.accent, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    style={[
      styles.chip, 
      selected && { borderColor: color, backgroundColor: color + '15' }
    ]}
    activeOpacity={0.75}
  >
    <Text style={[styles.chipText, selected && { color, fontFamily: Typography.fontFamilyBold }]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1, 
    borderRadius: 6,
    paddingHorizontal: 8, 
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { 
    fontSize: 10, 
    fontWeight: '600', 
    fontFamily: Typography.fontFamilyBold,
  },

  progressTrack: { backgroundColor: Colors.surfaceVariant, width: '100%', overflow: 'hidden' },
  progressFill:  {
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 2,
  },

  statCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1, 
    borderColor: Colors.border,
    borderRadius: 12, 
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  statLabel: { 
    fontSize: 10, 
    color: Colors.textMuted, 
    fontWeight: '600', 
    letterSpacing: 1.2, 
    fontFamily: Typography.fontFamilyBold 
  },
  statValue: { 
    fontSize: 26, 
    fontWeight: 'bold', 
    marginTop: 6, 
    fontFamily: Typography.mono 
  },

  sectionHeader: {
    fontSize: 11, 
    color: Colors.textDim, 
    fontWeight: '700',
    letterSpacing: 1.5, 
    fontFamily: Typography.fontFamilyBold, 
    marginVertical: 10,
    marginTop: 18,
  },

  methodTag: {
    backgroundColor: Colors.border, 
    borderRadius: 4,
    paddingHorizontal: 7, 
    paddingVertical: 2,
  },
  methodText: { 
    fontSize: 9, 
    color: Colors.textSecondary, 
    fontFamily: Typography.mono 
  },

  emptyState: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 40, 
    marginVertical: 20 
  },
  emptyTitle: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: Colors.textSecondary, 
    fontFamily: Typography.fontFamilyBold 
  },
  emptySubtitle: { 
    fontSize: 12, 
    color: Colors.textMuted, 
    fontFamily: Typography.fontFamily, 
    textAlign: 'center', 
    marginTop: 4,
    lineHeight: 18 
  },

  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1, 
    borderColor: Colors.border,
    borderRadius: 12, 
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },

  chip: {
    borderWidth: 1, 
    borderColor: Colors.border, 
    borderRadius: 8,
    paddingHorizontal: 14, 
    paddingVertical: 8,
    backgroundColor: Colors.surface,
  },
  chipText: { 
    fontSize: 12, 
    color: Colors.textMuted, 
    fontFamily: Typography.fontFamily 
  },
});
