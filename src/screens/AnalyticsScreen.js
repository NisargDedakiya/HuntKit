// src/screens/AnalyticsScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, StatusBar } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { getTargets, getAllFindings, getTasks } from '../data/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SectionHeader } from '../components';

export default function AnalyticsScreen() {
  const [targets, setTargets] = useState([]);
  const [findings, setFindings] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);

  const loadData = async () => {
    setTargets(await getTargets());
    setFindings(await getAllFindings());
    setTasks(await getTasks());
    try {
      const rawNotes = await AsyncStorage.getItem('bh_notes');
      setNotes(rawNotes ? JSON.parse(rawNotes) : []);
    } catch {
      setNotes([]);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  // 📈 1. Hunt Streak Counter
  const streak = useMemoStreak(targets, findings, notes);

  // 🔴 2. Total bugs by severity
  const severityStats = React.useMemo(() => {
    const counts = { Critical: 0, High: 0, Medium: 0, Low: 0, Info: 0 };
    findings.forEach(f => {
      if (counts[f.severity] !== undefined) {
        counts[f.severity]++;
      }
    });
    return counts;
  }, [findings]);

  // 📱 3. Bugs by platform
  const platformStats = React.useMemo(() => {
    const platforms = {};
    findings.forEach(f => {
      // Find the platform from target
      const t = targets.find(target => target.id === f.targetId);
      const plat = t ? t.platform : 'Unknown';
      platforms[plat] = (platforms[plat] || 0) + 1;
    });
    return Object.entries(platforms).sort((a, b) => b[1] - a[1]);
  }, [findings, targets]);

  // 📅 4. Monthly findings timeline
  const monthlyTimeline = React.useMemo(() => {
    const months = {};
    findings.forEach(f => {
      const date = new Date(f.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months[key] = (months[key] || 0) + 1;
    });
    return Object.entries(months).sort((a, b) => a[0].localeCompare(b[0])).slice(-6); // last 6 months
  }, [findings]);

  // 🏆 5. Top 3 most used vuln types
  const topVulns = React.useMemo(() => {
    const types = {};
    findings.forEach(f => {
      types[f.vulnType] = (types[f.vulnType] || 0) + 1;
    });
    return Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [findings]);

  // 💰 6. Total bounty earned over time
  const bountyEarned = findings.filter(f => f.status === 'Rewarded').reduce((sum, f) => sum + (f.bountyEarned || 0), 0);

  // 📋 7. Framework completion % per target
  const frameworkCompletion = React.useMemo(() => {
    return targets.map(t => {
      const targetTasks = tasks.filter(task => task.targetId === t.id);
      const total = targetTasks.length;
      const done = targetTasks.filter(task => task.isDone).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      return { id: t.id, name: t.name, pct };
    }).sort((a, b) => b.pct - a.pct);
  }, [targets, tasks]);

  const maxVal = Math.max(...Object.values(severityStats), 1);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📊 Analytics</Text>
        <Text style={styles.headerSub}>Offline hunt analysis & metrics</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Streak & Bounty */}
        <View style={styles.topMetricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricEmoji}>🔥</Text>
            <View>
              <Text style={styles.metricVal}>{streak} Days</Text>
              <Text style={styles.metricLabel}>HUNT STREAK</Text>
            </View>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricEmoji}>💰</Text>
            <View>
              <Text style={[styles.metricVal, { color: Colors.green }]}>${bountyEarned}</Text>
              <Text style={styles.metricLabel}>TOTAL BOUNTIES</Text>
            </View>
          </View>
        </View>

        {/* Bugs by Severity */}
        <SectionHeader title="Bugs by Severity" />
        <View style={styles.sectionCard}>
          {Object.entries(severityStats).map(([sev, count]) => {
            const color = Colors.severity[sev];
            const pct = (count / maxVal) * 100;
            return (
              <View key={sev} style={styles.barRow}>
                <Text style={[styles.barLabel, { color }]}>{sev.toUpperCase().padEnd(9)}</Text>
                <View style={styles.barWrapper}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
                </View>
                <Text style={styles.barCount}>{count}</Text>
              </View>
            );
          })}
        </View>

        {/* Bugs by Platform */}
        <SectionHeader title="Bugs by Platform" />
        <View style={styles.sectionCard}>
          {platformStats.length === 0 ? (
            <Text style={styles.emptyText}>No platform data available.</Text>
          ) : (
            platformStats.map(([plat, count]) => {
              const totalCount = findings.length || 1;
              const pct = Math.round((count / totalCount) * 100);
              const color = Colors.platform[plat] || Colors.accent;
              return (
                <View key={plat} style={styles.platRow}>
                  <View style={styles.platInfo}>
                    <Text style={styles.platName}>{plat}</Text>
                    <Text style={styles.platCount}>{count} bugs ({pct}%)</Text>
                  </View>
                  <View style={styles.platBarContainer}>
                    <View style={[styles.platBarFill, { width: `${pct}%`, backgroundColor: color }]} />
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Top 3 Vulnerabilities & Monthly Timeline */}
        <View style={styles.gridContainer}>
          <View style={[styles.gridCell, { marginRight: 5 }]}>
            <SectionHeader title="Top Vuln Types" />
            <View style={[styles.sectionCard, { flex: 1, minHeight: 140 }]}>
              {topVulns.length === 0 ? (
                <Text style={styles.emptyText}>No vulnerabilities logged.</Text>
              ) : (
                topVulns.map(([type, count], i) => (
                  <View key={type} style={styles.topVulnItem}>
                    <Text style={styles.topVulnRank}>#{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.topVulnName} numberOfLines={1}>{type}</Text>
                      <Text style={styles.topVulnSub}>{count} findings</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
          <View style={[styles.gridCell, { marginLeft: 5 }]}>
            <SectionHeader title="Monthly Findings" />
            <View style={[styles.sectionCard, { flex: 1, minHeight: 140 }]}>
              {monthlyTimeline.length === 0 ? (
                <Text style={styles.emptyText}>No monthly findings data.</Text>
              ) : (
                monthlyTimeline.map(([month, count]) => {
                  const [, m] = month.split('-');
                  const monthName = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(m)-1];
                  return (
                    <View key={month} style={styles.timelineItem}>
                      <Text style={styles.timelineLabel}>{monthName}</Text>
                      <View style={styles.timelineBarWrapper}>
                        <View style={[styles.timelineBarFill, { width: `${Math.min(count * 20, 100)}%` }]} />
                      </View>
                      <Text style={styles.timelineCount}>{count}</Text>
                    </View>
                  );
                })
              )}
            </View>
          </View>
        </View>

        {/* Target Framework Completion */}
        <SectionHeader title="Framework Completion per Target" />
        <View style={[styles.sectionCard, { marginBottom: 30 }]}>
          {frameworkCompletion.length === 0 ? (
            <Text style={styles.emptyText}>No targets available.</Text>
          ) : (
            frameworkCompletion.map(item => (
              <View key={item.id} style={styles.completionRow}>
                <View style={styles.completionInfo}>
                  <Text style={styles.completionName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.completionPct}>{item.pct}% Complete</Text>
                </View>
                <View style={styles.completionBarContainer}>
                  <View style={[styles.completionBarFill, { width: `${item.pct}%`, backgroundColor: item.pct === 100 ? Colors.green : Colors.accent }]} />
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// Custom hook / function to calculate activity streak
function useMemoStreak(targets, findings, notes) {
  return React.useMemo(() => {
    const dates = new Set();
    
    // Helper to format date
    const addDate = (ts) => {
      if (!ts) return;
      const d = new Date(ts);
      dates.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    };

    // Add activity dates
    targets.forEach(t => {
      addDate(t.createdAt);
      addDate(t.lastActiveAt);
    });
    findings.forEach(f => {
      addDate(f.createdAt);
      addDate(f.updatedAt);
    });
    notes.forEach(n => {
      addDate(n.createdAt);
      addDate(n.updatedAt);
    });

    if (dates.size === 0) return 0;

    // Sort unique dates ascending
    const sorted = Array.from(dates).sort((a, b) => a.localeCompare(b));
    
    // Check active streak ending today or yesterday
    const todayStr = getFormattedDate(new Date());
    const yesterdayStr = getFormattedDate(new Date(Date.now() - 86400000));
    
    if (!dates.has(todayStr) && !dates.has(yesterdayStr)) {
      return 0; // Streak is broken
    }

    let currentStreak = 0;
    let checkDate = dates.has(todayStr) ? new Date() : new Date(Date.now() - 86400000);

    while (true) {
      const checkStr = getFormattedDate(checkDate);
      if (dates.has(checkStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1); // go back one day
      } else {
        break;
      }
    }

    return currentStreak;
  }, [targets, findings, notes]);
}

function getFormattedDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.accent, fontFamily: 'monospace' },
  headerSub:   { fontSize: 11, color: Colors.textDim, fontFamily: 'monospace', marginTop: 2 },
  scroll: { padding: 16 },
  
  topMetricsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  metricBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 14,
    gap: 12,
  },
  metricEmoji: { fontSize: 24 },
  metricVal: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  metricLabel: { fontSize: 9, color: Colors.textDim, fontFamily: 'monospace', marginTop: 2 },

  sectionCard: {
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 16,
    marginBottom: 14,
  },
  
  // Severity Bars
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
  },
  barLabel: {
    width: 80,
    fontSize: 10,
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  barWrapper: {
    flex: 1,
    height: 10,
    backgroundColor: Colors.surface,
    borderRadius: 5,
    overflow: 'hidden',
    marginHorizontal: 10,
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
  },
  barCount: {
    fontSize: 11,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
    fontWeight: '700',
    width: 20,
    textAlign: 'right',
  },

  // Platform list
  platRow: {
    marginBottom: 12,
  },
  platInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  platName: {
    fontSize: 12,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
    fontWeight: '700',
  },
  platCount: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
  platBarContainer: {
    height: 6,
    backgroundColor: Colors.surface,
    borderRadius: 3,
    overflow: 'hidden',
  },
  platBarFill: {
    height: '100%',
  },

  // Grid Containers
  gridContainer: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  gridCell: {
    flex: 1,
  },
  
  // Vuln Rank
  topVulnItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  topVulnRank: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.amber,
    fontFamily: 'monospace',
  },
  topVulnName: {
    fontSize: 12,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
  },
  topVulnSub: {
    fontSize: 9,
    color: Colors.textDim,
    fontFamily: 'monospace',
  },

  // Timeline
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  timelineLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'monospace',
    width: 32,
  },
  timelineBarWrapper: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.surface,
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  timelineBarFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 3,
  },
  timelineCount: {
    fontSize: 10,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
    width: 14,
    textAlign: 'right',
  },

  // Completion row
  completionRow: {
    marginBottom: 12,
  },
  completionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  completionName: {
    fontSize: 12,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
    fontWeight: '700',
    flex: 1,
    marginRight: 10,
  },
  completionPct: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
  completionBarContainer: {
    height: 8,
    backgroundColor: Colors.surface,
    borderRadius: 4,
    overflow: 'hidden',
  },
  completionBarFill: {
    height: '100%',
    borderRadius: 4,
  },

  emptyText: {
    fontSize: 11,
    color: Colors.textDim,
    fontFamily: 'monospace',
    textAlign: 'center',
    paddingVertical: 20,
  },
});
