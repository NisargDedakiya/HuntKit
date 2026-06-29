// src/screens/TargetDetailScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Clipboard,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../theme/colors';
import { StatusBadge, PlatformBadge, SectionHeader } from '../components';
import { getTargets, saveTarget, deleteTarget, getTasksForTarget, getFindingsForTarget, getNotesForTarget } from '../data/storage';
import { TARGET_STATUSES } from '../data/framework';
import { getHunterProfile, generateBugcrowdHeader, generateHackerOneHeader, generateCurlFlag, generateBurpHeader } from '../data/hunterProfile';

export default function TargetDetailScreen({ navigation, route }) {
  const { targetId } = route.params;
  const [target,   setTarget]   = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [findings, setFindings] = useState([]);
  const [notes,    setNotes]    = useState([]);
  const [profile,  setProfile]  = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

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

      const prof = await getHunterProfile();
      setProfile(prof);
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

  const copyText = (text, key) => {
    Clipboard.setString(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (!target) return null;

  const progressPct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const critCount   = findings.filter(f => f.severity === 'Critical').length;
  const highCount   = findings.filter(f => f.severity === 'High').length;
  const bounty      = findings.filter(f => f.status === 'Rewarded').reduce((s, f) => s + (f.bountyEarned || 0), 0);

  const isH1 = target.platform === 'HackerOne';
  const username = isH1 ? (profile?.hackeroneUsername || '') : (profile?.bugcrowdUsername || '');
  const hasUsername = username.trim().length > 0;

  const headerVal = isH1 
    ? generateHackerOneHeader(target.name, username) 
    : generateBugcrowdHeader(target.name, username);
  const curlVal = generateCurlFlag(target.name, target.platform, username);
  const burpVal = generateBurpHeader(target.name, target.platform, username);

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

        {/* Researcher Identification */}
        <View style={styles.idCard}>
          <Text style={styles.idCardTitle}>🪪 RESEARCHER IDENTIFICATION</Text>
          
          {!hasUsername ? (
            <TouchableOpacity 
              style={styles.warningContainer}
              onPress={() => navigation.navigate('Settings')}
            >
              <Text style={styles.warningText}>
                ⚠️ Set your username in Settings to generate identification headers
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={{ gap: 10, marginTop: 10 }}>
              <View style={styles.idRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.idLabel}>HTTP HEADER</Text>
                  <Text style={styles.idValue} selectable>{headerVal}</Text>
                </View>
                <TouchableOpacity onPress={() => copyText(headerVal, 'header')} style={styles.idCopyBtn}>
                  <Ionicons name={copiedKey === 'header' ? 'checkmark' : 'copy-outline'} size={12} color={copiedKey === 'header' ? Colors.green : Colors.accent} />
                  <Text style={[styles.idCopyText, { color: copiedKey === 'header' ? Colors.green : Colors.accent }]}>{copiedKey === 'header' ? 'Copied' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.idRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.idLabel}>CURL FLAG</Text>
                  <Text style={styles.idValue} selectable>{curlVal}</Text>
                </View>
                <TouchableOpacity onPress={() => copyText(curlVal, 'curl')} style={styles.idCopyBtn}>
                  <Ionicons name={copiedKey === 'curl' ? 'checkmark' : 'copy-outline'} size={12} color={copiedKey === 'curl' ? Colors.green : Colors.accent} />
                  <Text style={[styles.idCopyText, { color: copiedKey === 'curl' ? Colors.green : Colors.accent }]}>{copiedKey === 'curl' ? 'Copied' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.idRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.idLabel}>BURP SUITE FORMAT</Text>
                  <Text style={styles.idValue} selectable>{burpVal}</Text>
                </View>
                <TouchableOpacity onPress={() => copyText(burpVal, 'burp')} style={styles.idCopyBtn}>
                  <Ionicons name={copiedKey === 'burp' ? 'checkmark' : 'copy-outline'} size={12} color={copiedKey === 'burp' ? Colors.green : Colors.accent} />
                  <Text style={[styles.idCopyText, { color: copiedKey === 'burp' ? Colors.green : Colors.accent }]}>{copiedKey === 'burp' ? 'Copied' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {TARGET_STATUSES.map(s => {
            const sel   = target.status === s;
            const color = Colors.status[s] || Colors.textMuted;
            return (
              <TouchableOpacity key={s} onPress={() => updateStatus(s)}
                style={[styles.statusChip, sel && { borderColor: color, backgroundColor: color + '15' }]}>
                <Text style={[styles.statusChipText, sel && { color, fontFamily: 'monospace', fontWeight: 'bold' }]}>{s}</Text>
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
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.findingTitle} numberOfLines={1}>{f.title}</Text>
                    <Text style={[styles.findingMeta, { color, fontFamily: 'monospace' }]}>{f.severity} · {f.vulnType}</Text>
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
      style={[styles.actionBtn, { borderColor: color + '55', backgroundColor: color + '11' }]}>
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

  infoCard:    { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 16, gap: 10, marginBottom: 8 },
  infoTop:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  targetName:  { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', flex: 1, marginRight: 10 },
  infoRow:     { gap: 4 },
  infoLabel:   { fontSize: 9, color: Colors.textDim, fontFamily: 'monospace', letterSpacing: 1.2 },
  infoValue:   { fontSize: 12, color: Colors.textSecondary, fontFamily: 'monospace' },
  badges:      { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  bountyBadge: { borderWidth: 1, borderColor: Colors.green + '55', backgroundColor: Colors.green + '15', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  bountyText:  { fontSize: 10, color: Colors.green, fontFamily: 'monospace' },
  openProgramBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.accent + '55',
    backgroundColor: Colors.accent + '15',
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 8,
  },
  openProgramBtnText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },

  statsRow:    { flexDirection: 'row', gap: 8, marginBottom: 8 },
  statMini:    { flex: 1, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 12, alignItems: 'center' },
  statValue:   { fontSize: 20, fontWeight: '700', fontFamily: 'monospace' },
  statLabel:   { fontSize: 9, color: Colors.textMuted, fontFamily: 'monospace', marginTop: 4 },

  statusChip:  { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.surface },
  statusChipText: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace' },

  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  actionBtn:   { borderWidth: 1, borderRadius: 12, paddingVertical: 14, width: '47%', alignItems: 'center' },
  actionText:  { fontSize: 13, fontWeight: '600', fontFamily: 'monospace' },

  findingRow:  { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 3, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  findingTitle:{ fontSize: 14, color: Colors.textPrimary, fontFamily: 'monospace', fontWeight: '600' },
  findingMeta: { fontSize: 11, fontFamily: 'monospace', marginTop: 3 },
  findingStatus:{ backgroundColor: Colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: Colors.border },
  findingStatusText: { fontSize: 9, color: Colors.textSecondary, fontFamily: 'monospace' },

  // Researcher ID Card styles
  idCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  idCardTitle: {
    fontSize: 10,
    color: '#F59E0B',
    fontFamily: 'monospace',
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  warningContainer: {
    marginTop: 10,
    backgroundColor: Colors.amber + '15',
    borderWidth: 1,
    borderColor: Colors.amber + '33',
    borderRadius: 8,
    padding: 12,
  },
  warningText: {
    color: Colors.amber,
    fontSize: 11,
    fontFamily: 'monospace',
    lineHeight: 16,
    textAlign: 'center',
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  idLabel: {
    fontSize: 8,
    color: Colors.textDim,
    fontFamily: 'monospace',
    fontWeight: '700',
    letterSpacing: 1,
  },
  idValue: {
    fontSize: 11,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
    marginTop: 2,
    lineHeight: 15,
  },
  idCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceVariant,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  idCopyText: {
    fontSize: 10,
    fontFamily: 'monospace',
    fontWeight: '700',
  },
});
