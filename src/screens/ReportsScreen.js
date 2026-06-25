// src/screens/ReportsScreen.js
import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, ScrollView,
  StyleSheet, Alert, Modal, Image
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../theme/colors';
import { SeverityBadge, EmptyState } from '../components';
import { getTargets, getAllFindings, saveFinding, deleteFinding } from '../data/storage';
import { SEVERITIES, FINDING_STATUSES } from '../data/framework';
import { Swipeable } from 'react-native-gesture-handler';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

export default function ReportsScreen({ navigation, route }) {
  const [targets,    setTargets]    = useState([]);
  const [findings,   setFindings]   = useState([]);
  const [filterTarget, setFilterTarget] = useState(null);
  const [filterSev,    setFilterSev]    = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const swipeableRefs = useRef(new Map());

  useFocusEffect(useCallback(() => {
    (async () => {
      setTargets(await getTargets());
      setFindings(await getAllFindings());
      
      const targetParam = route.params?.targetId;
      if (targetParam) {
        setFilterTarget(targetParam);
        navigation.setParams({ targetId: undefined });
      }
    })();
  }, [route.params?.targetId]));

  const onDelete = (finding) => {
    const ref = swipeableRefs.current.get(finding.id);
    if (ref) ref.close();

    Alert.alert('Delete Finding', `Delete "${finding.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteFinding(finding.id);
        setFindings(prev => prev.filter(f => f.id !== finding.id));
      }},
    ]);
  };

  const updateStatus = async (finding, status) => {
    const updated = { ...finding, status };
    await saveFinding(updated);
    setFindings(prev => prev.map(f => f.id === finding.id ? updated : f));
  };

  const onCopyReport = async (finding) => {
    const reportText = formatReportText(finding);
    await Clipboard.setStringAsync(reportText);
    Alert.alert('Copied', 'Professionally formatted bug report copied to clipboard!');
  };

  const onExportReport = async (finding) => {
    const reportText = formatReportText(finding);
    const cleanTitle = finding.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const filename = `finding_${cleanTitle || 'report'}.txt`;
    const fileUri = `${FileSystem.documentDirectory}${filename}`;
    
    try {
      await FileSystem.writeAsStringAsync(fileUri, reportText);
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/plain',
        dialogTitle: 'Export Finding Report',
      });
    } catch (err) {
      Alert.alert('Export Failed', err.message || 'Could not export file.');
    }
  };

  const formatReportText = (f) => {
    return `Title: ${f.title}
Severity: ${f.severity} | CVSS: ${f.cvssScore || 'N/A'}
Vulnerability Type: ${f.vulnType}
Endpoint: ${f.endpoint || 'N/A'}
Parameter: ${f.parameter || 'N/A'}

Steps to Reproduce:
${f.stepsToReproduce || 'No steps provided.'}

Impact:
${f.impact || 'No impact details provided.'}

Remediation:
${f.remediation || 'No remediation provided.'}`;
  };

  const filtered = findings.filter(f => {
    const matchTarget = !filterTarget || f.targetId === filterTarget;
    const matchSev    = !filterSev    || f.severity === filterSev;
    return matchTarget && matchSev;
  });

  const totalBounty = findings.filter(f => f.status === 'Rewarded').reduce((s, f) => s + (f.bountyEarned || 0), 0);

  const renderRightActions = (item) => {
    return (
      <TouchableOpacity
        style={styles.deleteSwipeBtn}
        onPress={() => onDelete(item)}
        activeOpacity={0.8}
      >
        <Ionicons name="trash-outline" size={20} color="#fff" />
        <Text style={styles.deleteSwipeText}>Delete</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🐛 Findings</Text>
          <Text style={styles.headerSub}>{findings.length} total · ${totalBounty} earned</Text>
        </View>
        {targets.length > 0 && (
          <TouchableOpacity style={styles.addBtn}
            onPress={() => navigation.navigate('AddFinding', {
              targetId: filterTarget || targets[0]?.id,
              onSave: async () => setFindings(await getAllFindings()),
            })}>
            <Ionicons name="add" size={22} color={Colors.red} />
          </TouchableOpacity>
        )}
      </View>

      {/* Target filter */}
      {targets.length > 0 && (
        <View style={{ maxHeight: 52 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={styles.filterRow} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}>
            <TouchableOpacity onPress={() => setFilterTarget(null)}
              style={[styles.chip, !filterTarget && { borderColor: Colors.red, backgroundColor: Colors.red + '15' }]}>
              <Text style={[styles.chipText, !filterTarget && { color: Colors.red, fontFamily: Typography.fontFamilyBold }]}>All Targets</Text>
            </TouchableOpacity>
            {targets.map(t => {
              const sel = filterTarget === t.id;
              return (
                <TouchableOpacity key={t.id} onPress={() => setFilterTarget(sel ? null : t.id)}
                  style={[styles.chip, sel && { borderColor: Colors.red, backgroundColor: Colors.red + '15' }]}>
                  <Text style={[styles.chipText, sel && { color: Colors.red, fontFamily: Typography.fontFamilyBold }]}>{t.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Severity filter */}
      <View style={{ maxHeight: 52 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.filterRow} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}>
          <TouchableOpacity onPress={() => setFilterSev(null)}
            style={[styles.chip, !filterSev && { borderColor: Colors.textMuted, backgroundColor: Colors.textMuted + '15' }]}>
            <Text style={[styles.chipText, !filterSev && { color: Colors.textSecondary, fontFamily: Typography.fontFamilyBold }]}>All Severities</Text>
          </TouchableOpacity>
          {SEVERITIES.map(s => {
            const sel = filterSev === s;
            const color = Colors.severity[s];
            return (
              <TouchableOpacity key={s} onPress={() => setFilterSev(sel ? null : s)}
                style={[styles.chip, sel && { borderColor: color, backgroundColor: color + '15' }]}>
                <Text style={[styles.chipText, sel && { color, fontFamily: Typography.fontFamilyBold }]}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {filtered.length === 0 ? (
        <EmptyState emoji="🐛" title="No Findings Yet" subtitle={"Tap + to log your first bug"} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={f => f.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 80, gap: 12 }}
          renderItem={({ item }) => (
            <Swipeable
              ref={ref => {
                if (ref) {
                  swipeableRefs.current.set(item.id, ref);
                } else {
                  swipeableRefs.current.delete(item.id);
                }
              }}
              renderRightActions={() => renderRightActions(item)}
              friction={2}
              rightThreshold={40}
            >
              <FindingCard finding={item}
                onStatusChange={(s) => updateStatus(item, s)}
                onDelete={() => onDelete(item)}
                onOpenImage={(uri) => setSelectedImage(uri)}
                onCopyReport={() => onCopyReport(item)}
                onExportReport={() => onExportReport(item)}
              />
            </Swipeable>
          )}
        />
      )}

      {/* Full screen image modal */}
      <Modal visible={!!selectedImage} transparent={true} animationType="fade" onRequestClose={() => setSelectedImage(null)}>
        <View style={styles.modalBg}>
          <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setSelectedImage(null)}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
          <Image source={{ uri: selectedImage }} style={styles.modalImage} resizeMode="contain" />
        </View>
      </Modal>
    </View>
  );
}

function FindingCard({ finding, onStatusChange, onDelete, onOpenImage, onCopyReport, onExportReport }) {
  const [showStatuses, setShowStatuses] = useState(false);
  const sevColor = Colors.severity[finding.severity] || Colors.textMuted;
  return (
    <View style={[styles.findingCard, { borderColor: Colors.border }]}>
      <TouchableOpacity onPress={() => setShowStatuses(!showStatuses)} activeOpacity={0.85}>
        <View style={styles.findingTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.findingTitle} numberOfLines={2}>{finding.title}</Text>
            <View style={styles.findingMeta}>
              <SeverityBadge severity={finding.severity} />
              <View style={styles.vulnTag}>
                <Text style={styles.vulnText}>{finding.vulnType}</Text>
              </View>
            </View>
            {finding.endpoint ? (
              <View style={styles.endpointWrapper}>
                <Text style={styles.endpoint} numberOfLines={1}>{finding.endpoint}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.findingRight}>
            <View style={[styles.statusTag]}>
              <Text style={styles.statusText}>{finding.status}</Text>
            </View>
            {finding.cvssScore > 0 && <Text style={[styles.cvss, { color: sevColor }]}>CVSS {finding.cvssScore}</Text>}
            {finding.bountyEarned > 0 && <Text style={styles.bounty}>${finding.bountyEarned}</Text>}
          </View>
        </View>
      </TouchableOpacity>

      {/* Expanded detail view */}
      {showStatuses && (
        <View style={styles.expandedContainer}>
          {finding.parameter ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PARAMETER</Text>
              <Text style={styles.detailValue}>{finding.parameter}</Text>
            </View>
          ) : null}

          {finding.stepsToReproduce ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>STEPS TO REPRODUCE</Text>
              <View style={styles.codeBlock}>
                <Text style={styles.codeText}>{finding.stepsToReproduce}</Text>
              </View>
            </View>
          ) : null}

          {finding.impact ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>IMPACT</Text>
              <Text style={styles.detailValue}>{finding.impact}</Text>
            </View>
          ) : null}

          {finding.remediation ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>REMEDIATION</Text>
              <Text style={styles.detailValue}>{finding.remediation}</Text>
            </View>
          ) : null}

          {/* Screenshot thumbnail */}
          {finding.screenshotUri ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>ATTACHED SCREENSHOT</Text>
              <TouchableOpacity onPress={() => onOpenImage(finding.screenshotUri)} style={styles.thumbnailWrapper} activeOpacity={0.9}>
                <Image source={{ uri: finding.screenshotUri }} style={styles.thumbnail} />
                <View style={styles.thumbnailOverlay}>
                  <Ionicons name="expand" size={14} color="#fff" />
                  <Text style={styles.thumbnailText}>VIEW FULL SCREEN</Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Export / copy report actions */}
          <View style={styles.exportRow}>
            <TouchableOpacity style={[styles.exportBtn, { borderColor: Colors.accent }]} onPress={onCopyReport}>
              <Ionicons name="copy-outline" size={14} color={Colors.accent} />
              <Text style={[styles.exportBtnText, { color: Colors.accent }]}>Copy Report</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.exportBtn, { borderColor: Colors.green }]} onPress={onExportReport}>
              <Ionicons name="share-outline" size={14} color={Colors.green} />
              <Text style={[styles.exportBtnText, { color: Colors.green }]}>Export Text</Text>
            </TouchableOpacity>
          </View>

          {/* Status update flow */}
          <Text style={styles.detailLabel}>UPDATE STATUS</Text>
          <View style={styles.statusFlow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
              {FINDING_STATUSES.map(st => {
                const sel = finding.status === st;
                return (
                  <TouchableOpacity key={st} onPress={() => onStatusChange(st)}
                    style={[styles.statusChip, sel && { borderColor: Colors.green, backgroundColor: Colors.green + '15' }]}>
                    <Text style={[styles.statusChipText, sel && { color: Colors.green, fontFamily: Typography.fontFamilyBold }]}>{st}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={14} color={Colors.red} />
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  headerSub:   { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily, marginTop: 2 },
  addBtn: { backgroundColor: Colors.red + '15', borderWidth: 1, borderColor: Colors.red + '66', borderRadius: 8, padding: 8 },
  filterRow: { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  chip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily },
  findingCard: { backgroundColor: Colors.surface, borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  findingTop: { flexDirection: 'row', padding: 16, gap: 12 },
  findingTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold, marginBottom: 8 },
  findingMeta: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8, alignItems: 'center' },
  vulnTag: { backgroundColor: Colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: Colors.border },
  vulnText: { fontSize: 10, color: Colors.textSecondary, fontFamily: Typography.fontFamilyBold },
  endpointWrapper: {
    backgroundColor: Colors.surfaceVariant + '33',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight + '15',
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  endpoint: { fontSize: 10, color: Colors.accent, fontFamily: Typography.mono },
  findingRight: { alignItems: 'flex-end', gap: 6 },
  statusTag: { backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 9, color: Colors.textSecondary, fontFamily: Typography.fontFamilyBold },
  cvss: { fontSize: 11, fontFamily: Typography.mono, fontWeight: '700' },
  bounty: { fontSize: 12, color: Colors.green, fontWeight: '700', fontFamily: Typography.mono },
  
  // Expanded Styles
  expandedContainer: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    padding: 16,
    backgroundColor: Colors.surfaceVariant + '15',
  },
  detailRow: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Colors.textDim,
    fontFamily: Typography.fontFamilyBold,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  detailValue: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: Typography.fontFamily,
    lineHeight: 18,
  },
  codeBlock: {
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    marginTop: 2,
  },
  codeText: {
    fontSize: 11,
    color: Colors.textPrimary,
    fontFamily: Typography.mono,
    lineHeight: 16,
  },
  thumbnailWrapper: {
    width: 140,
    height: 90,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
    marginTop: 4,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  thumbnailText: {
    fontSize: 8,
    color: '#fff',
    fontFamily: Typography.fontFamilyBold,
    fontWeight: 'bold',
  },
  exportRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 12,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: Typography.fontFamilyBold,
  },
  statusFlow: { paddingVertical: 4 },
  statusChip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  statusChipText: { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily },
  deleteBtn: { borderWidth: 1, borderColor: Colors.red + '55', borderRadius: 6, padding: 8, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  
  // Swipe styles
  deleteSwipeBtn: {
    backgroundColor: Colors.red,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
    borderRadius: 12,
    flexDirection: 'column',
    gap: 4,
    alignSelf: 'flex-end',
  },
  deleteSwipeText: {
    color: '#fff',
    fontSize: 11,
    fontFamily: Typography.fontFamilyBold,
    fontWeight: 'bold',
  },

  // Modal styles
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 52,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  modalImage: {
    width: '100%',
    height: '80%',
  },
});
