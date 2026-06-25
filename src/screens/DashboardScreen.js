// src/screens/DashboardScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { StatCard, SectionHeader, StatusBadge, PlatformBadge, EmptyState, Card } from '../components';
import { getTargets, getAllFindings } from '../data/storage';

export default function DashboardScreen({ navigation }) {
  const [targets,  setTargets]  = useState([]);
  const [findings, setFindings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setTargets(await getTargets());
    setFindings(await getAllFindings());
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const stats = {
    targets:  targets.length,
    active:   targets.filter(t => t.status === 'Active').length,
    findings: findings.length,
    critical: findings.filter(f => f.severity === 'Critical').length,
    high:     findings.filter(f => f.severity === 'High').length,
    bounty:   findings.filter(f => f.status === 'Rewarded').reduce((s, f) => s + (f.bountyEarned || 0), 0),
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>🛡️ BugHunter Pro</Text>
          <Text style={styles.headerSub}>{new Date().toDateString()}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('GlobalSearch')}>
            <Ionicons name="search-outline" size={20} color={Colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Settings')}>
            <Ionicons name="settings-outline" size={20} color={Colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddTarget')}>
            <Ionicons name="add" size={20} color={Colors.accent} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Stats */}
        <SectionHeader title="Overview" />
        <View style={styles.statsGrid}>
          <StatCard label="TARGETS"  value={String(stats.targets)}  color={Colors.accent}  style={styles.statCell} />
          <StatCard label="ACTIVE"   value={String(stats.active)}   color={Colors.amber}   style={styles.statCell} />
        </View>
        <View style={[styles.statsGrid, { marginTop: 10 }]}>
          <StatCard label="FINDINGS" value={String(stats.findings)} color={Colors.orange}  style={styles.statCell} />
          <StatCard label="CRITICAL" value={String(stats.critical)} color={Colors.red}     style={styles.statCell} />
        </View>
        <View style={[styles.statsGrid, { marginTop: 10 }]}>
          <StatCard label="HIGH"     value={String(stats.high)}     color={Colors.orange}  style={styles.statCell} />
          <StatCard label="BOUNTY $" value={`$${stats.bounty}`}     color={Colors.green}   style={styles.statCell} />
        </View>

        {/* Targets */}
        <SectionHeader title="Targets" />
        {targets.length === 0 ? (
          <EmptyState emoji="🎯" title="No Targets Yet" subtitle={'Tap + to add your first program'} />
        ) : (
          targets.map(target => (
            <TargetCard
              key={target.id}
              target={target}
              onPress={() => navigation.navigate('TargetDetail', { targetId: target.id })}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

function TargetCard({ target, onPress }) {
  return (
    <Card onPress={onPress} style={styles.targetCard}>
      <View style={styles.targetTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.targetName}>{target.name}</Text>
          {target.scope ? <Text style={styles.targetScope} numberOfLines={1}>{target.scope}</Text> : null}
        </View>
        <StatusBadge status={target.status} />
      </View>
      <View style={styles.targetBottom}>
        <PlatformBadge platform={target.platform} />
        {target.maxBounty > 0 && (
          <View style={[styles.bountyTag]}>
            <Text style={{ fontSize: 10, color: Colors.green, fontFamily: 'monospace' }}>Max ${target.maxBounty}</Text>
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, paddingHorizontal: 16, paddingTop: 52, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.accent, fontFamily: 'monospace' },
  headerSub:   { fontSize: 11, color: Colors.textDim, fontFamily: 'monospace', marginTop: 2 },
  addBtn: {
    backgroundColor: Colors.accent + '22', borderWidth: 1, borderColor: Colors.accent,
    borderRadius: 8, padding: 8,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIconBtn: {
    backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, padding: 8,
  },
  scroll: { padding: 16, paddingBottom: 32 },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statCell:  { flex: 1 },
  targetCard: { marginBottom: 10 },
  targetTop:  { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 },
  targetName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  targetScope:{ fontSize: 11, color: Colors.textDim, fontFamily: 'monospace', marginTop: 2 },
  targetBottom: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  bountyTag: {
    borderWidth: 1, borderColor: Colors.green, backgroundColor: Colors.green + '22',
    borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2,
  },
});
