// src/components/index.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

// ─── SeverityBadge ────────────────────────────────────────────────────────────
export const SeverityBadge = ({ severity, small }) => {
  const color = Colors.severity[severity] || Colors.textDim;
  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: color + '22' }]}>
      <Text style={[styles.badgeText, { color, fontSize: small ? 8 : 10 }]}>{severity}</Text>
    </View>
  );
};

// ─── StatusBadge ─────────────────────────────────────────────────────────────
export const StatusBadge = ({ status }) => {
  const color = Colors.status[status] || Colors.textMuted;
  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: color + '22' }]}>
      <Text style={[styles.badgeText, { color }]}>{status}</Text>
    </View>
  );
};

// ─── PlatformBadge ───────────────────────────────────────────────────────────
export const PlatformBadge = ({ platform }) => {
  const color = Colors.platform[platform] || Colors.textMuted;
  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: color + '22' }]}>
      <Text style={[styles.badgeText, { color }]}>{platform}</Text>
    </View>
  );
};

// ─── ProgressBar ─────────────────────────────────────────────────────────────
export const ProgressBar = ({ progress, color = Colors.accent, height = 4 }) => (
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
    <Text style={{ fontSize: 44 }}>{emoji}</Text>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptySubtitle}>{subtitle}</Text>
  </View>
);

// ─── Card wrapper ────────────────────────────────────────────────────────────
export const Card = ({ children, style, onPress }) => {
  if (onPress) return (
    <TouchableOpacity onPress={onPress} style={[styles.card, style]} activeOpacity={0.75}>
      {children}
    </TouchableOpacity>
  );
  return <View style={[styles.card, style]}>{children}</View>;
};

// ─── Chip ─────────────────────────────────────────────────────────────────────
export const Chip = ({ label, selected, color = Colors.accent, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    style={[styles.chip, selected && { borderColor: color, backgroundColor: color + '22' }]}
    activeOpacity={0.7}
  >
    <Text style={[styles.chipText, selected && { color }]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1, borderRadius: 4,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  badgeText: { fontSize: 10, fontWeight: '600', fontFamily: 'monospace' },

  progressTrack: { backgroundColor: Colors.border, width: '100%', overflow: 'hidden' },
  progressFill:  {},

  statCard: {
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, padding: 14,
  },
  statLabel: { fontSize: 9, color: Colors.textDim, fontWeight: '600', letterSpacing: 1.2, fontFamily: 'monospace' },
  statValue: { fontSize: 24, fontWeight: '700', marginTop: 4, fontFamily: 'monospace' },

  sectionHeader: {
    fontSize: 10, color: Colors.textDim, fontWeight: '600',
    letterSpacing: 1.5, fontFamily: 'monospace', marginVertical: 8,
  },

  methodTag: {
    backgroundColor: Colors.border, borderRadius: 3,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  methodText: { fontSize: 9, color: Colors.textMuted, fontFamily: 'monospace' },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: Colors.textMuted, fontFamily: 'monospace' },
  emptySubtitle: { fontSize: 12, color: Colors.textDim, fontFamily: 'monospace', textAlign: 'center' },

  card: {
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: 10, padding: 14,
  },

  chip: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 6,
    paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: Colors.surfaceVariant,
  },
  chipText: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace' },
});
