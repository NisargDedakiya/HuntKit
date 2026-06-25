// src/screens/TargetDetailScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { StatusBadge, PlatformBadge, SectionHeader } from '../components';
import { getTargets, saveTarget, deleteTarget, getTasksForTarget, getFindingsForTarget, getNotesForTarget } from '../data/storage';
import { TARGET_STATUSES } from '../data/framework';

export default function TargetDetailScreen({ navigation, route }) {
  const { targetId } = route.params;
  const [target,   setTarget]   = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [findings, setFindings] = useState([]);
  const [notes,    setNotes]    = useState([]);

  useFocusEffect(useCallback(() => {
    (async () => {
      const targets = await getTargets();
      const t = targets.find(t => t.id === targetId);
      if (!t) { navigation.goBack(); return; }
      setTarget(t);

      const tasks = await getTasksForTarget(targetId);
      setProgress({ done: tasks.filter(t => t.isDone).length, total: tasks.length });

      setFindings(await getFindingsForTarget(targetId));
      setNotes(await getNotesForTarget(targetId));
    })();
  }, [targetId]));

  const onDelete = () => {
    Alert.alert('Delete Target', `Delete "${target?.name}" and all its data?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteTarget(targetId);
        navigation.goBack();
      }},
    ]);
  };

  const updateStatus = async (status) => {
    const updated = { ...target, status, lastActiveAt: Date.now() };
    await saveTarget(updated);
    setTarget(updated);
  };

  if (!target) return null;

  const progressPct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const critCount   = findings.filter(f => f.severity === 'Critical').length;
  const highCount   = findings.filter(f => f.severity === 'High').length;
  const bounty      = findings.filter(f => f.status === 'Rewarded').reduce((s, f) => s + (f.bountyEarned || 0), 0);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{target.name}</Text>
        <TouchableOpacity onPress={onDelete}>
          <Ionicons name="trash-outline" size={20} color={Colors.red} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoTop}>
            <Text style={styles.targetName}>{target.name}</Text>
            <StatusBadge status={target.status} />
          </View>
          {target.scope ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>SCOPE</Text>
              <Text style={styles.infoValue}>{target.scope}</Text>
            </View>
          ) : null}
          {target.programUrl ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>PROGRAM</Text>
              <Text style={[styles.infoValue, { color: Colors.accent }]} numberOfLines={1}>{target.programUrl}</Text>
            </View>
          ) : null}
          <View style={styles.badges}>
            <PlatformBadge platform={target.platform} />
            {target.maxBounty > 0 && (
              <View style={styles.bountyBadge}>
                <Text style={styles.bountyText}>Max ${target.maxBounty}</Text>
              </View>
            )}
          </View>
          {target.programUrl ? (
            <TouchableOpacity
              style={styles.openProgramBtn}
              onPress={async () => {
                try {
                  await WebBrowser.openBrowserAsync(target.programUrl);
                } catch (err) {
                  Alert.alert('Error', 'Could not open URL in browser.');
                }
              }}
            >
              <Ionicons name="earth" size={14} color={Colors.accent} />
              <Text style={styles.openProgramBtnText}>Open Program URL</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Stats */}
        <SectionHeader title="Stats" />
        <View style={styles.statsRow}>
          <StatMini label="Framework" value={`${progressPct}%`} color={Colors.accent} />
          <StatMini label="Findings"  value={String(findings.length)} color={Colors.orange} />
          <StatMini label="Critical"  value={String(critCount)} color={Colors.red} />
          <StatMini label="Bounty"    value={`$${bounty}`} color={Colors.green} />
        </View>

        {/* Status update */}
        <SectionHeader title="Update Status" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {TARGET_STATUSES.map(s => {
            const sel   = target.status === s;
            const color = Colors.status[s] || Colors.textMuted;
            return (
              <TouchableOpacity key={s} onPress={() => updateStatus(s)}
                style={[styles.statusChip, sel && { borderColor: color, backgroundColor: color + '22' }]}>
                <Text style={[styles.statusChipText, sel && { color }]}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Quick Actions */}
        <SectionHeader title="Quick Actions" />
        <View style={styles.actionsGrid}>
          <ActionBtn label="📋 Framework" color={Colors.accent}  onPress={() => navigation.navigate('Framework')} />
          <ActionBtn label="📓 Notes"     color={Colors.purple}  onPress={() => navigation.navigate('Notes')} />
          <ActionBtn label="🐛 Log Bug"   color={Colors.red}     onPress={() => navigation.navigate('AddFinding', { targetId, onSave: () => {} })} />
          <ActionBtn label="📊 Reports"   color={Colors.green}   onPress={() => navigation.navigate('Reports')} />
        </View>

        {/* Recent Findings */}
        {findings.length > 0 && (
          <>
            <SectionHeader title={`Recent Findings (${findings.length})`} />
            {findings.slice(0, 3).map(f => {
              const color = Colors.severity[f.severity] || Colors.textMuted;
              return (
                <View key={f.id} style={[styles.findingRow, { borderLeftColor: color }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.findingTitle} numberOfLines={1}>{f.title}</Text>
                    <Text style={[styles.findingMeta, { color }]}>{f.severity} · {f.vulnType}</Text>
                  </View>
                  <View style={styles.findingStatus}>
                    <Text style={styles.findingStatusText}>{f.status}</Text>
                  </View>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function StatMini({ label, value, color }) {
  return (
    <View style={styles.statMini}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ActionBtn({ label, color, onPress }) {
  return (
    <TouchableOpacity onPress={onPress}
      style={[styles.actionBtn, { borderColor: color + '66', backgroundColor: color + '11' }]}>
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', flex: 1, marginHorizontal: 12 },
  scroll:      { padding: 16, paddingBottom: 40 },

  infoCard:    { backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 16, gap: 10, marginBottom: 8 },
  infoTop:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  targetName:  { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', flex: 1, marginRight: 10 },
  infoRow:     { gap: 2 },
  infoLabel:   { fontSize: 9, color: Colors.textDim, fontFamily: 'monospace', letterSpacing: 1 },
  infoValue:   { fontSize: 12, color: Colors.textSecondary, fontFamily: 'monospace' },
  badges:      { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  bountyBadge: { borderWidth: 1, borderColor: Colors.green, backgroundColor: Colors.green + '22', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2 },
  bountyText:  { fontSize: 10, color: Colors.green, fontFamily: 'monospace' },
  openProgramBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.accent + '55',
    backgroundColor: Colors.accent + '11',
    borderRadius: 6,
    paddingVertical: 8,
    marginTop: 8,
  },
  openProgramBtnText: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },

  statsRow:    { flexDirection: 'row', gap: 10, marginBottom: 8 },
  statMini:    { flex: 1, backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, padding: 10, alignItems: 'center' },
  statValue:   { fontSize: 20, fontWeight: '700', fontFamily: 'monospace' },
  statLabel:   { fontSize: 9, color: Colors.textDim, fontFamily: 'monospace', marginTop: 2 },

  statusChip:  { borderWidth: 1, borderColor: Colors.border, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7 },
  statusChipText: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace' },

  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  actionBtn:   { borderWidth: 1, borderRadius: 8, paddingVertical: 14, width: '47%', alignItems: 'center' },
  actionText:  { fontSize: 13, fontWeight: '600', fontFamily: 'monospace' },

  findingRow:  { backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 3, borderRadius: 8, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  findingTitle:{ fontSize: 13, color: Colors.textPrimary, fontFamily: 'monospace', fontWeight: '600' },
  findingMeta: { fontSize: 10, fontFamily: 'monospace', marginTop: 2 },
  findingStatus:{ backgroundColor: Colors.border, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  findingStatusText: { fontSize: 9, color: Colors.textMuted, fontFamily: 'monospace' },
});
