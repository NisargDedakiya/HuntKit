// src/screens/AIResultScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Clipboard, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../theme/colors';
import { getAnalysisById } from '../data/aiService';
import { saveTarget, seedTasksForTarget } from '../data/storage';
import { getHunterProfile, generateCurlFlag } from '../data/hunterProfile';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

const TABS = [
  { key: 'summary',   label: '📊 Summary'  },
  { key: 'paths',     label: '🗺️ Paths'    },
  { key: 'todo',      label: '✅ Todo'     },
  { key: 'tools',     label: '🔧 Tools'    },
  { key: 'framework', label: '📋 Framework'},
];

export default function AIResultScreen({ navigation, route }) {
  const { analysisId } = route.params;
  const [analysis, setAnalysis] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');
  const [copied, setCopied]   = useState(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await getAnalysisById(analysisId);
        if (res) {
          const profile = await getHunterProfile();
          const platLower = (res.platform || '').toLowerCase();
          const username = platLower === 'hackerone' ? profile.hackeroneUsername : profile.bugcrowdUsername;

          if (username && res.toolStack?.length > 0) {
            const updatedToolStack = res.toolStack.map(tool => {
              if (tool.command && tool.command.includes('curl')) {
                if (!tool.command.includes('X-Bug-Bounty')) {
                  const curlFlag = generateCurlFlag(res.programName, res.platform, username);
                  // Safely insert curlFlag after the 'curl' command word
                  const updatedCmd = tool.command.replace(/\bcurl\b/, `curl ${curlFlag}`);
                  return { ...tool, command: updatedCmd };
                }
              }
              return tool;
            });
            setAnalysis({ ...res, toolStack: updatedToolStack });
          } else {
            setAnalysis(res);
          }
        }
      } catch (err) {
        console.error('Error loading and post-processing analysis', err);
      }
    })();
  }, [analysisId]);

  const copy = (text, key) => {
    Clipboard.setString(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  // Import AI-generated framework as a real target in the app
  const importAsTarget = async () => {
    setImporting(true);
    try {
      const targetId = uuidv4();
      const target = {
        id: targetId,
        name: analysis.programName,
        scope: analysis.scopeText?.substring(0, 200) || '',
        platform: analysis.platform,
        programUrl: analysis.programUrl || '',
        maxBounty: 0,
        status: 'Active',
        createdAt: Date.now(),
        lastActiveAt: Date.now(),
      };
      await saveTarget(target);

      // Seed default tasks first
      await seedTasksForTarget(targetId);

      // Then add AI custom framework tasks on top
      if (analysis.customFramework?.length > 0) {
        const { addCustomTask } = require('../data/storage');
        for (const phase of analysis.customFramework) {
          for (const task of phase.tasks || []) {
            await addCustomTask({
               id: uuidv4(),
               targetId,
               phaseId: phase.phaseId,
               label:   `[AI] ${task.label}`,
               tool:    task.tool,
               method:  task.method,
               isDone:  false,
               severity: null,
               createdAt: Date.now(),
            });
          }
        }
      }

      setImporting(false);
      Alert.alert(
        '✅ Imported!',
        `"${analysis.programName}" added to your targets with AI-generated tasks.`,
        [{ text: 'View Target', onPress: () => navigation.navigate('Main') }]
      );
    } catch (e) {
      setImporting(false);
      Alert.alert('Error', 'Failed to import target.');
    }
  };

  if (!analysis) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{analysis.programName}</Text>
          <Text style={styles.headerSub}>{analysis.platform} · AI Analysis</Text>
        </View>
        <TouchableOpacity onPress={importAsTarget} style={styles.importBtn} disabled={importing}>
          {importing
            ? <ActivityIndicator size="small" color={Colors.accent} />
            : <Text style={styles.importText}>↓ Import</Text>
          }
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={{ maxHeight: 48 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.tabRow} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center' }}>
          {TABS.map(t => (
            <TouchableOpacity key={t.key} onPress={() => setActiveTab(t.key)}
              style={[styles.tab, activeTab === t.key && styles.tabActive]}>
              <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.scroll}>
        {activeTab === 'summary'   && <SummaryTab   a={analysis} />}
        {activeTab === 'paths'     && <PathsTab     a={analysis} />}
        {activeTab === 'todo'      && <TodoTab      a={analysis} />}
        {activeTab === 'tools'     && <ToolsTab     a={analysis} copy={copy} copied={copied} />}
        {activeTab === 'framework' && <FrameworkTab a={analysis} />}
      </ScrollView>
    </View>
  );
}

// ─── Summary Tab ──────────────────────────────────────────────────────────────
function SummaryTab({ a }) {
  const diffColor = { Beginner: Colors.green, Intermediate: Colors.amber, Advanced: Colors.orange, Expert: Colors.red }[a.difficultyLevel] || Colors.textMuted;
  return (
    <View style={{ gap: 14 }}>
      {/* Summary card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Executive Summary</Text>
        <Text style={styles.cardBody}>{a.summary}</Text>
      </View>

      {/* Meta row */}
      <View style={styles.metaRow}>
        <MetaBadge label="Difficulty" value={a.difficultyLevel} color={diffColor} />
        <MetaBadge label="Est. Bounty" value={a.estimatedBountyRange} color={Colors.green} />
      </View>

      {/* Target Types */}
      {a.targetTypes?.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Target Types</Text>
          <View style={styles.tagRow}>
            {a.targetTypes.map(t => <TypeTag key={t} label={t} />)}
          </View>
        </View>
      )}

      {/* High Value Targets */}
      {a.highValueTargets?.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🎯 High Value Targets</Text>
          {a.highValueTargets.map((hvt, i) => (
            <View key={i} style={styles.hvtRow}>
              <View style={styles.hvtLeft}>
                <Text style={styles.hvtTarget}>{hvt.target}</Text>
                <Text style={styles.hvtReason}>{hvt.reason}</Text>
              </View>
              <PriorityBadge priority={hvt.priority} />
            </View>
          ))}
        </View>
      )}

      {/* Out of Scope */}
      {a.outOfScope?.length > 0 && (
        <View style={[styles.card, { borderColor: Colors.red + '44' }]}>
          <Text style={[styles.cardTitle, { color: Colors.red }]}>🚫 Out of Scope</Text>
          {a.outOfScope.map((item, i) => (
            <Text key={i} style={styles.oos}>• {item}</Text>
          ))}
        </View>
      )}

      {/* Focus Areas */}
      {a.focusAreas?.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔥 Focus Areas</Text>
          {a.focusAreas.map((f, i) => <Text key={i} style={styles.focusItem}>▸ {f}</Text>)}
        </View>
      )}

      {/* Tips */}
      {a.tips?.length > 0 && (
        <View style={[styles.card, { borderColor: Colors.accent + '44' }]}>
          <Text style={[styles.cardTitle, { color: Colors.accent }]}>💡 Hunter Tips</Text>
          {a.tips.map((tip, i) => (
            <Text key={i} style={styles.tip}>💡 {tip}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Attack Paths Tab ─────────────────────────────────────────────────────────
function PathsTab({ a }) {
  const [expanded, setExpanded] = useState(null);
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.sectionHint}>Tap a path to expand steps</Text>
      {(a.attackPaths || []).map((path, i) => {
        const likelihoodColor = { High: Colors.red, Medium: Colors.amber, Low: Colors.green }[path.likelihood] || Colors.textMuted;
        const isOpen = expanded === path.id;
        return (
          <TouchableOpacity key={path.id || i} onPress={() => setExpanded(isOpen ? null : path.id)}
            style={[styles.pathCard, { borderColor: Colors.border }]} activeOpacity={0.85}>
            <View style={styles.pathTop}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.pathTitle}>{path.title}</Text>
                <Text style={styles.pathTarget}>🎯 {path.target}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <LikelihoodBadge likelihood={path.likelihood} />
                {path.potentialBounty && <Text style={styles.pathBounty}>{path.potentialBounty}</Text>}
              </View>
            </View>

            <Text style={styles.pathDesc} numberOfLines={isOpen ? undefined : 2}>{path.description}</Text>

            {path.vulnTypes?.length > 0 && (
              <View style={styles.tagRow}>
                {path.vulnTypes.map(v => <TypeTag key={v} label={v} />)}
              </View>
            )}

            {isOpen && path.steps?.length > 0 && (
              <View style={styles.stepsContainer}>
                <Text style={styles.stepsTitle}>ATTACK STEPS</Text>
                {path.steps.map((step, si) => (
                  <View key={si} style={styles.stepRow}>
                    <Text style={styles.stepNum}>{si + 1}</Text>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            )}

            <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.textDim}
              style={{ alignSelf: 'center', marginTop: 6 }} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Todo Tab ─────────────────────────────────────────────────────────────────
function TodoTab({ a }) {
  const [checked, setChecked] = useState({});
  const todos = a.todoList || [];
  const done  = Object.values(checked).filter(Boolean).length;

  return (
    <View style={{ gap: 8 }}>
      {/* Progress */}
      <View style={styles.todoProgress}>
        <View style={styles.todoPBar}>
          <View style={[styles.todoPFill, { width: `${todos.length ? (done / todos.length) * 100 : 0}%` }]} />
        </View>
        <Text style={styles.todoProgressText}>{done}/{todos.length} done</Text>
      </View>

      {todos.map((item, i) => {
        const priColor = { Critical: Colors.red, High: Colors.orange, Medium: Colors.amber, Low: Colors.blue }[item.priority] || Colors.textDim;
        const isDone = checked[item.id || i];
        return (
          <TouchableOpacity key={item.id || i} onPress={() => setChecked(prev => ({ ...prev, [item.id || i]: !prev[item.id || i] }))}
            style={[styles.todoCard, isDone && styles.todoCardDone]} activeOpacity={0.82}>
            <View style={styles.todoRow}>
              {/* Checkbox */}
              <View style={[styles.todoCb, isDone && { backgroundColor: Colors.green, borderColor: Colors.green }]}>
                {isDone && <Ionicons name="checkmark" size={11} color="#000" />}
              </View>
              <View style={{ flex: 1, paddingLeft: 4 }}>
                <Text style={[styles.todoTask, isDone && styles.todoDoneText]}>{item.task}</Text>
                <View style={styles.todoMeta}>
                  <Text style={styles.todoTool}>🔧 {item.tool}</Text>
                  <CatTag cat={item.category} />
                  <View style={[styles.priTag, { borderColor: priColor, backgroundColor: priColor + '15' }]}>
                    <Text style={[styles.priText, { color: priColor }]}>{item.priority}</Text>
                  </View>
                </View>
                {item.why && <Text style={styles.todoWhy}>💡 {item.why}</Text>}
                {item.estimatedTime && <Text style={styles.todoTime}>⏱ {item.estimatedTime}</Text>}
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Tools Tab ────────────────────────────────────────────────────────────────
function ToolsTab({ a, copy, copied }) {
  const tools = a.toolStack || [];
  const categories = [...new Set(tools.map(t => t.category))];
  return (
    <View style={{ gap: 14 }}>
      {categories.map(cat => (
        <View key={cat}>
          <Text style={styles.toolCatHeader}>{cat}</Text>
          <View style={{ gap: 8 }}>
            {tools.filter(t => t.category === cat).map((tool, i) => {
              const key = `${cat}:${tool.tool}`;
              const wasCopied = copied === key;
              return (
                <View key={i} style={styles.toolCard}>
                  <View style={styles.toolHeader}>
                    <Text style={styles.toolName}>{tool.tool}</Text>
                    <TouchableOpacity onPress={() => copy(tool.command, key)} style={styles.copyBtn}>
                      <Ionicons name={wasCopied ? 'checkmark-circle' : 'copy-outline'} size={15}
                        color={wasCopied ? Colors.green : Colors.accent} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.toolPurpose}>{tool.purpose}</Text>
                  {tool.command && (
                    <View style={styles.cmdContainer}>
                      <Text style={styles.toolCmd} selectable>{tool.command}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

// ─── Framework Tab ────────────────────────────────────────────────────────────
function FrameworkTab({ a }) {
  const [activePhase, setActivePhase] = useState(0);
  const phases = a.customFramework || [];
  if (!phases.length) return <Text style={styles.cardBody}>No framework generated.</Text>;
  const phase = phases[activePhase];

  return (
    <View style={{ gap: 12 }}>
      {/* Phase tabs */}
      <View style={{ maxHeight: 68 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {phases.map((p, i) => {
            const sel = activePhase === i;
            const color = p.color || Colors.accent;
            return (
              <TouchableOpacity key={i} onPress={() => setActivePhase(i)}
                style={[styles.phaseTab, sel && { borderColor: color, backgroundColor: color + '15' }]}>
                <Text style={{ fontSize: 18 }}>{p.emoji}</Text>
                <Text style={[styles.phaseTabText, sel && { color, fontFamily: Typography.fontFamilyBold }]} numberOfLines={1}>{p.phaseName}</Text>
                <Text style={[styles.phaseCount, sel && { color }]}>{p.tasks?.length || 0} tasks</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Tasks */}
      <View style={{ gap: 8 }}>
        {(phase.tasks || []).map((task, i) => {
          const priColor = { High: Colors.red, Medium: Colors.amber, Low: Colors.blue }[task.priority] || Colors.textDim;
          return (
            <View key={i} style={styles.fwTask}>
              <View style={styles.fwTaskLeft}>
                <View style={[styles.fwDot, { backgroundColor: phase.color || Colors.accent }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fwTaskLabel}>{task.label}</Text>
                  <View style={styles.fwTaskMeta}>
                    <Text style={styles.fwTaskTool}>🔧 {task.tool}</Text>
                    <View style={styles.fwMethodTag}>
                      <Text style={styles.fwMethodText}>{task.method}</Text>
                    </View>
                    <View style={[styles.fwPriTag, { borderColor: priColor }]}>
                      <Text style={[styles.fwPriText, { color: priColor }]}>{task.priority}</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── Tiny shared components ───────────────────────────────────────────────────
const MetaBadge = ({ label, value, color }) => (
  <View style={[metaStyles.card, { flex: 1 }]}>
    <Text style={metaStyles.label}>{label}</Text>
    <Text style={[metaStyles.value, { color }]}>{value || '—'}</Text>
  </View>
);
const metaStyles = StyleSheet.create({
  card:  { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 14 },
  label: { fontSize: 9, color: Colors.textDim, fontFamily: Typography.fontFamilyBold, letterSpacing: 1 },
  value: { fontSize: 14, fontWeight: '700', fontFamily: Typography.mono, marginTop: 4 },
});

const PriorityBadge = ({ priority }) => {
  const color = { Critical: Colors.red, High: Colors.orange, Medium: Colors.amber, Low: Colors.blue }[priority] || Colors.textDim;
  return (
    <View style={{ borderWidth: 1, borderColor: color, backgroundColor: color + '15', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
      <Text style={{ fontSize: 9, color, fontFamily: Typography.fontFamilyBold }}>{priority}</Text>
    </View>
  );
};

const LikelihoodBadge = ({ likelihood }) => {
  const color = { High: Colors.red, Medium: Colors.amber, Low: Colors.green }[likelihood] || Colors.textDim;
  return (
    <View style={{ borderWidth: 1, borderColor: color, backgroundColor: color + '15', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}>
      <Text style={{ fontSize: 9, color, fontFamily: Typography.fontFamilyBold }}>{likelihood}</Text>
    </View>
  );
};

const TypeTag = ({ label }) => (
  <View style={{ backgroundColor: Colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: Colors.border }}>
    <Text style={{ fontSize: 10, color: Colors.textSecondary, fontFamily: Typography.fontFamilyBold }}>{label}</Text>
  </View>
);

const CatTag = ({ cat }) => (
  <View style={{ backgroundColor: Colors.purple + '15', borderWidth: 1, borderColor: Colors.purple + '55', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
    <Text style={{ fontSize: 9, color: Colors.purple, fontFamily: Typography.fontFamilyBold }}>{cat}</Text>
  </View>
);

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  loading:   { flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  headerSub:   { fontSize: 10, color: Colors.textMuted, fontFamily: Typography.fontFamily },
  importBtn: {
    backgroundColor: Colors.accent, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8,
  },
  importText: { fontSize: 12, color: '#000', fontWeight: '700', fontFamily: Typography.fontFamilyBold },

  tabRow:        { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab:           { borderWidth: 1, borderColor: 'transparent', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, marginVertical: 8 },
  tabActive:     { borderColor: Colors.accent, backgroundColor: Colors.accent + '15' },
  tabText:       { fontSize: 11, color: Colors.textDim, fontFamily: Typography.fontFamilyBold },
  tabTextActive: { color: Colors.accent, fontWeight: '700' },

  scroll: { padding: 16, paddingBottom: 60 },

  card:      { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 16, gap: 8 },
  cardTitle: { fontSize: 11, color: Colors.textDim, fontWeight: '700', fontFamily: Typography.fontFamilyBold, letterSpacing: 0.5 },
  cardBody:  { fontSize: 13, color: Colors.textSecondary, fontFamily: Typography.fontFamily, lineHeight: 20 },

  metaRow:   { flexDirection: 'row', gap: 10 },
  tagRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },

  hvtRow:    { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.border },
  hvtLeft:   { flex: 1 },
  hvtTarget: { fontSize: 13, color: Colors.textPrimary, fontWeight: '600', fontFamily: Typography.mono },
  hvtReason: { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily, marginTop: 2 },
  oos:       { fontSize: 12, color: Colors.red, fontFamily: Typography.mono, paddingVertical: 2 },
  focusItem: { fontSize: 12, color: Colors.accent, fontFamily: Typography.fontFamily, paddingVertical: 2 },
  tip:       { fontSize: 12, color: Colors.textSecondary, fontFamily: Typography.fontFamily, paddingVertical: 3, lineHeight: 18 },

  sectionHint: { fontSize: 11, color: Colors.textDim, fontFamily: Typography.fontFamily, marginBottom: 6 },

  pathCard:  { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 16, gap: 8 },
  pathTop:   { flexDirection: 'row', gap: 10 },
  pathTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  pathTarget:{ fontSize: 11, color: Colors.textDim, fontFamily: Typography.mono, marginTop: 2 },
  pathDesc:  { fontSize: 12, color: Colors.textSecondary, fontFamily: Typography.fontFamily, lineHeight: 18 },
  pathBounty:{ fontSize: 11, color: Colors.green, fontFamily: Typography.mono, fontWeight: '700' },

  stepsContainer: { backgroundColor: Colors.surfaceVariant + '33', borderRadius: 8, padding: 12, gap: 8, borderWidth: 1, borderColor: Colors.border, marginTop: 6 },
  stepsTitle:     { fontSize: 9, color: Colors.textDim, letterSpacing: 1.5, fontFamily: Typography.fontFamilyBold, marginBottom: 4 },
  stepRow:        { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stepNum:        { fontSize: 11, color: Colors.accent, fontFamily: Typography.mono, fontWeight: '700', minWidth: 16 },
  stepText:       { fontSize: 12, color: Colors.textSecondary, fontFamily: Typography.fontFamily, flex: 1, lineHeight: 18 },

  todoProgress:     { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  todoPBar:         { flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  todoPFill:        { height: '100%', backgroundColor: Colors.green, borderRadius: 3 },
  todoProgressText: { fontSize: 11, color: Colors.textDim, fontFamily: Typography.fontFamilyBold },

  todoCard:     { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 14 },
  todoCardDone: { opacity: 0.5, backgroundColor: Colors.surface },
  todoRow:      { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  todoCb: {
    width: 20, height: 20, borderRadius: 6, borderWidth: 2,
    borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1,
  },
  todoTask:     { fontSize: 13, color: Colors.textPrimary, fontFamily: Typography.fontFamily, fontWeight: '500', lineHeight: 18 },
  todoDoneText: { color: Colors.textDim, textDecorationLine: 'line-through' },
  todoMeta:     { flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 },
  todoTool:     { fontSize: 10, color: Colors.accent, fontFamily: Typography.mono },
  todoWhy:      { fontSize: 11, color: Colors.textDim, fontFamily: Typography.fontFamily, marginTop: 6, lineHeight: 16 },
  todoTime:     { fontSize: 10, color: Colors.amber, fontFamily: Typography.mono, marginTop: 4 },
  priTag:       { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  priText:      { fontSize: 9, fontFamily: Typography.fontFamilyBold },

  toolCatHeader: { fontSize: 10, color: Colors.textDim, letterSpacing: 1.5, fontFamily: Typography.fontFamilyBold, marginBottom: 8, marginTop: 12, fontWeight: '700' },
  toolCard:      { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 14, gap: 6 },
  toolHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toolName:      { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  toolPurpose:   { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily },
  cmdContainer: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight + '22',
    marginTop: 4,
  },
  toolCmd:       { fontSize: 11, color: Colors.accent, fontFamily: Typography.mono, lineHeight: 16 },
  copyBtn:       { padding: 4 },

  phaseTab:      { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center', flexDirection: 'row', minWidth: 120 },
  phaseTabText:  { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily, textAlign: 'center', marginLeft: 6 },
  phaseCount:    { fontSize: 9, color: Colors.textDim, fontFamily: Typography.mono, marginLeft: 6 },

  fwTask:        { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 14 },
  fwTaskLeft:    { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  fwDot:         { width: 8, height: 8, borderRadius: 4, marginTop: 6, flexShrink: 0 },
  fwTaskLabel:   { fontSize: 13, color: Colors.textPrimary, fontFamily: Typography.fontFamily, fontWeight: '500', lineHeight: 18 },
  fwTaskMeta:    { flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 },
  fwTaskTool:    { fontSize: 10, color: Colors.accent, fontFamily: Typography.mono },
  fwMethodTag:   { backgroundColor: Colors.surfaceVariant, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: Colors.border },
  fwMethodText:  { fontSize: 9, color: Colors.textSecondary, fontFamily: Typography.mono },
  fwPriTag:      { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  fwPriText:     { fontSize: 9, fontFamily: Typography.fontFamilyBold },
});
