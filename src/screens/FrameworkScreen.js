// src/screens/FrameworkScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, FlatList,
  StyleSheet, Alert, Modal, KeyboardAvoidingView, Platform, TextInput, Clipboard,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../theme/colors';
import { ProgressBar, SectionHeader, MethodTag, EmptyState, SeverityBadge } from '../components';
import { getTargets, getTasksForTarget, updateTask, addCustomTask, deleteTask } from '../data/storage';
import { PHASES, SEVERITIES, getToolDetails } from '../data/framework';
import { BHInput } from './AddTargetScreen';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

export default function FrameworkScreen() {
  const [targets,    setTargets]    = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [tasks,      setTasks]      = useState([]);
  const [activePhase,setActivePhase]= useState(0); // Default to Phase 0 (Identification)
  const [showAdd,    setShowAdd]    = useState(false);

  useFocusEffect(useCallback(() => {
    (async () => {
      const t = await getTargets();
      setTargets(t);
      if (!selectedId && t.length > 0) setSelectedId(t[0].id);
    })();
  }, []));

  useFocusEffect(useCallback(() => {
    if (selectedId) loadTasks();
  }, [selectedId]));

  const loadTasks = async () => {
    const t = await getTasksForTarget(selectedId);
    setTasks(t);
  };

  const toggle = async (task) => {
    const updated = { ...task, isDone: !task.isDone, completedAt: !task.isDone ? Date.now() : null };
    await updateTask(updated);
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
  };

  const setSeverity = async (task, sev) => {
    const updated = { ...task, severity: task.severity === sev ? null : sev };
    await updateTask(updated);
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
  };

  const removeTask = async (task) => {
    if (task.phaseId === 0) {
      Alert.alert('Mandatory Task', 'This task is mandatory and cannot be deleted.');
      return;
    }
    Alert.alert('Delete Task', `Delete "${task.label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteTask(task.id);
        setTasks(prev => prev.filter(t => t.id !== task.id));
      }},
    ]);
  };

  const phase = PHASES.find(p => p.id === activePhase);
  const phaseTasks = tasks.filter(t => t.phaseId === activePhase);
  const done = phaseTasks.filter(t => t.isDone).length;
  const activeTarget = targets.find(t => t.id === selectedId);

  if (targets.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}><Text style={styles.headerTitle}>📋 Framework</Text></View>
        <EmptyState emoji="🎯" title="No Targets Yet" subtitle={"Add a target from Dashboard first"} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📋 Framework</Text>
      </View>

      {/* Target selector */}
      <View style={{ maxHeight: 54 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.targetRow} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}>
          {targets.map(t => {
            const sel = t.id === selectedId;
            return (
              <TouchableOpacity key={t.id} onPress={() => setSelectedId(t.id)}
                style={[styles.targetChip, sel && { borderColor: Colors.purple, backgroundColor: Colors.purple + '15' }]}>
                <Text style={[styles.targetChipText, sel && { color: Colors.purple, fontFamily: 'monospace', fontWeight: 'bold' }]}>{t.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Phase tabs */}
      <View style={{ maxHeight: 72 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.phaseRow} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}>
          {PHASES.map(p => {
            const pt = tasks.filter(t => t.phaseId === p.id);
            const pd = pt.filter(t => t.isDone).length;
            const sel = activePhase === p.id;
            return (
              <TouchableOpacity key={p.id} onPress={() => setActivePhase(p.id)}
                style={[styles.phaseTab, sel && { borderColor: p.color, backgroundColor: p.color + '15' }]}>
                <Text style={[styles.phaseEmoji]}>{p.emoji}</Text>
                <View style={{ marginLeft: 6 }}>
                  <Text style={[styles.phaseTabText, sel && { color: p.color, fontFamily: 'monospace', fontWeight: 'bold' }]} numberOfLines={1}>{p.name}</Text>
                  <Text style={[styles.phaseProgress, sel && { color: p.color }]}>{pd}/{pt.length}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        <View style={{ flex: 1 }}>
          <ProgressBar progress={phaseTasks.length ? done / phaseTasks.length : 0} color={phase?.color} height={6} />
        </View>
        <Text style={styles.progressText}>{done}/{phaseTasks.length} done</Text>
      </View>

      {/* Task list */}
      <FlatList
        data={phaseTasks}
        keyExtractor={t => t.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 80, gap: 10 }}
        renderItem={({ item }) => (
          <TaskItem task={item} activeTarget={activeTarget} phaseColor={phase?.color}
            onToggle={() => toggle(item)}
            onSeverity={(s) => setSeverity(item, s)}
            onDelete={() => removeTask(item)}
          />
        )}
        ListFooterComponent={
          activePhase !== 0 ? (
            <TouchableOpacity style={styles.addTaskBtn} onPress={() => setShowAdd(true)}>
              <Ionicons name="add" size={16} color={Colors.textMuted} />
              <Text style={styles.addTaskText}>Add Custom Task</Text>
            </TouchableOpacity>
          ) : null
        }
      />

      {/* Add custom task modal */}
      <AddTaskModal
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onAdd={async (label, tool, method) => {
          const task = {
            id: uuidv4(), targetId: selectedId, phaseId: activePhase,
            label, tool, method, isDone: false, severity: null, createdAt: Date.now(),
          };
          await addCustomTask(task);
          setTasks(prev => [...prev, task]);
          setShowAdd(false);
        }}
      />
    </View>
  );
}

function TaskItem({ task, activeTarget, phaseColor, onToggle, onSeverity, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const [copiedToolKey, setCopiedToolKey] = useState(null);

  const copyToolCmd = (cmd, key) => {
    Clipboard.setString(cmd);
    setCopiedToolKey(key);
    setTimeout(() => setCopiedToolKey(null), 2000);
  };

  const toolsList = task.tool ? task.tool.split(/[\/+,]/).map(t => t.trim()).filter(Boolean) : [];
  const isMandatory = task.phaseId === 0;

  return (
    <View style={[
      styles.taskCard,
      task.isDone && styles.taskCardDone,
      isMandatory && { borderColor: Colors.amber } // Amber border indicator
    ]}>
      <TouchableOpacity style={styles.taskRow} onPress={() => setExpanded(!expanded)} activeOpacity={0.85}>
        {/* Checkbox */}
        <TouchableOpacity onPress={onToggle}
          style={[styles.checkbox, task.isDone && { backgroundColor: phaseColor, borderColor: phaseColor }]}>
          {task.isDone && <Ionicons name="checkmark" size={12} color="#000" />}
        </TouchableOpacity>

        <View style={{ flex: 1, paddingLeft: 4 }}>
          {isMandatory && (
            <View style={styles.mandatoryBadge}>
              <Text style={styles.mandatoryBadgeText}>MANDATORY</Text>
            </View>
          )}
          <Text style={[styles.taskLabel, task.isDone && styles.taskDoneText]} numberOfLines={3}>
            {task.label}
          </Text>
          <View style={styles.taskMeta}>
            <Text style={styles.taskTool}>🔧 {task.tool}</Text>
            <MethodTag method={task.method} />
          </View>
        </View>
        {task.severity && <SeverityBadge severity={task.severity} small />}
      </TouchableOpacity>

      {expanded && (
        <View style={styles.taskExpanded}>
          {/* Note section for Phase 0 mandatory task */}
          {isMandatory && (
            <View style={styles.noteBox}>
              <Text style={styles.noteTitle}>⚠️ SOC REQUIREMENT</Text>
              <Text style={styles.noteText}>Bugcrowd SOC requirement — identifies you as authorized researcher</Text>
            </View>
          )}

          {/* Tools & Guidance section */}
          {toolsList.length > 0 && (
            <View style={styles.toolsSection}>
              <Text style={styles.sectionTitle}>🛠️ TOOL GUIDANCE</Text>
              {toolsList.map((toolName, index) => {
                const toolInfo = getToolDetails(toolName, activeTarget);
                const key = `${task.id}_${toolName}`;
                const isCopied = copiedToolKey === key;
                return (
                  <View key={index} style={styles.toolDetailCard}>
                    <View style={styles.toolHeader}>
                      <Text style={styles.toolDetailName}>{toolInfo.name}</Text>
                      {toolInfo.cmd && (
                        <TouchableOpacity onPress={() => copyToolCmd(toolInfo.cmd, key)} style={styles.toolCopyBtn}>
                          <Ionicons name={isCopied ? 'checkmark-circle' : 'copy-outline'} size={12} color={isCopied ? Colors.green : Colors.accent} />
                          <Text style={[styles.toolCopyText, { color: isCopied ? Colors.green : Colors.accent }]}>{isCopied ? 'Copied' : 'Copy'}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    {toolInfo.cmd ? (
                      <View style={styles.cmdBlock}>
                        <Text style={styles.cmdText} selectable>{toolInfo.cmd}</Text>
                      </View>
                    ) : (
                      <View style={styles.noCmdBadge}>
                        <Text style={styles.noCmdBadgeText}>Interactive / Manual</Text>
                      </View>
                    )}
                    <Text style={styles.toolDetailDesc}>{toolInfo.desc}</Text>
                  </View>
                );
              })}
            </View>
          )}

          <Text style={styles.severityLabel}>TAG SEVERITY</Text>
          <View style={styles.severityRow}>
            {SEVERITIES.map(s => {
              const color = Colors.severity[s];
              const sel = task.severity === s;
              return (
                <TouchableOpacity key={s} onPress={() => onSeverity(s)}
                  style={[styles.sevChip, sel && { borderColor: color, backgroundColor: color + '22' }]}>
                  <Text style={[styles.sevText, sel && { color, fontFamily: 'monospace', fontWeight: 'bold' }]}>{s}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          
          {!isMandatory && (
            <TouchableOpacity style={styles.deleteTask} onPress={onDelete}>
              <Ionicons name="trash-outline" size={13} color={Colors.red} />
              <Text style={styles.deleteTaskText}>Delete Task</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

function AddTaskModal({ visible, onClose, onAdd }) {
  const [label,  setLabel]  = useState('');
  const [tool,   setTool]   = useState('');
  const [method, setMethod] = useState('Manual');
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Add Custom Task</Text>
          <BHInput label="Task Label *" value={label} onChangeText={setLabel} placeholder="e.g. Check rate limiting" />
          <BHInput label="Tool" value={tool} onChangeText={setTool} placeholder="e.g. Burp Suite" />
          <BHInput label="Method" value={method} onChangeText={setMethod} placeholder="e.g. Manual" />
          <View style={styles.modalBtns}>
            <TouchableOpacity style={styles.modalCancel} onPress={onClose}>
              <Text style={{ color: Colors.textMuted, fontFamily: 'monospace', fontWeight: 'bold' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalSave}
              onPress={() => { if (label.trim()) onAdd(label.trim(), tool || 'manual', method || 'Manual'); }}>
              <Text style={{ color: Colors.accent, fontWeight: '700', fontFamily: 'monospace' }}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  targetRow:   { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  targetChip:  { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  targetChipText: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace' },
  phaseRow:    { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  phaseTab:    { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center', flexDirection: 'row', minWidth: 120 },
  phaseEmoji:  { fontSize: 16 },
  phaseTabText:{ fontSize: 11, color: Colors.textMuted, fontFamily: 'monospace', fontWeight: '600' },
  phaseProgress:{ fontSize: 9, color: Colors.textDim, fontFamily: 'monospace', marginTop: 1 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: Colors.surface },
  progressText: { fontSize: 11, color: Colors.textDim, fontFamily: 'monospace', minWidth: 60, textAlign: 'right' },
  taskCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, overflow: 'hidden' },
  taskCardDone: { backgroundColor: Colors.surface, borderColor: Colors.border, opacity: 0.5 },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 1, flexShrink: 0 },
  taskLabel: { fontSize: 13, color: Colors.textPrimary, fontFamily: 'monospace', fontWeight: '500', lineHeight: 18 },
  taskDoneText: { color: Colors.textDim, textDecorationLine: 'line-through' },
  taskMeta: { flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap', alignItems: 'center' },
  taskTool: { fontSize: 10, color: Colors.accent, fontFamily: 'monospace' },
  taskExpanded: { borderTopWidth: 1, borderTopColor: Colors.border, padding: 14, paddingLeft: 46, gap: 10, backgroundColor: Colors.surfaceVariant + '33' },
  severityLabel: { fontSize: 9, color: Colors.textDim, letterSpacing: 1.2, fontFamily: 'monospace' },
  severityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sevChip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  sevText: { fontSize: 10, color: Colors.textDim, fontFamily: 'monospace' },
  deleteTask: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  deleteTaskText: { fontSize: 11, color: Colors.red, fontFamily: 'monospace' },
  addTaskBtn: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 12,
    padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.surface, marginTop: 6,
  },
  addTaskText: { color: Colors.textMuted, fontSize: 12, fontFamily: 'monospace' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.7)' },
  modalCard: {
    backgroundColor: Colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16,
    padding: 20, borderTopWidth: 1, borderColor: Colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', marginBottom: 16 },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 12 },
  modalCancel: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  modalSave: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: Colors.accent, backgroundColor: Colors.accent + '15', alignItems: 'center' },
  toolsSection: { marginBottom: 14, gap: 8 },
  sectionTitle: { fontSize: 9, color: Colors.textDim, letterSpacing: 1.2, fontFamily: 'monospace', marginBottom: 4 },
  toolDetailCard: { backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, padding: 10, marginBottom: 6 },
  toolHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  toolDetailName: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  toolCopyBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 4, backgroundColor: Colors.border + '33' },
  toolCopyText: { fontSize: 10, fontFamily: 'monospace' },
  cmdBlock: { backgroundColor: Colors.bg, borderRadius: 6, padding: 8, borderWidth: 1, borderColor: Colors.border, marginBottom: 6 },
  cmdText: { fontSize: 10, color: Colors.accent, fontFamily: 'monospace', lineHeight: 14 },
  noCmdBadge: { alignSelf: 'flex-start', backgroundColor: Colors.purple + '22', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: Colors.purple + '44', marginBottom: 6 },
  noCmdBadgeText: { fontSize: 9, color: Colors.purple, fontFamily: 'monospace' },
  toolDetailDesc: { fontSize: 11, color: Colors.textMuted, fontFamily: 'monospace', lineHeight: 16 },

  // Phase 0 styling
  mandatoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.amber + '15',
    borderWidth: 1,
    borderColor: Colors.amber,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 6,
  },
  mandatoryBadgeText: {
    color: Colors.amber,
    fontSize: 9,
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  noteBox: {
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  noteTitle: {
    fontSize: 9,
    color: Colors.amber,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  noteText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
});
