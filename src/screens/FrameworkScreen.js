// src/screens/FrameworkScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, FlatList,
  StyleSheet, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { ProgressBar, SectionHeader, MethodTag, EmptyState, SeverityBadge } from '../components';
import { getTargets, getTasksForTarget, updateTask, addCustomTask, deleteTask } from '../data/storage';
import { PHASES, SEVERITIES } from '../data/framework';
import { BHInput } from './AddTargetScreen';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import {
  Modal, KeyboardAvoidingView, Platform, TextInput,
} from 'react-native';

export default function FrameworkScreen() {
  const [targets,    setTargets]    = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [tasks,      setTasks]      = useState([]);
  const [activePhase,setActivePhase]= useState(1);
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.targetRow} contentContainerStyle={{ padding: 10, gap: 8 }}>
        {targets.map(t => {
          const sel = t.id === selectedId;
          return (
            <TouchableOpacity key={t.id} onPress={() => setSelectedId(t.id)}
              style={[styles.targetChip, sel && { borderColor: Colors.accent, backgroundColor: Colors.accent + '22' }]}>
              <Text style={[styles.targetChipText, sel && { color: Colors.accent }]}>{t.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Phase tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.phaseRow} contentContainerStyle={{ paddingHorizontal: 10, gap: 6 }}>
        {PHASES.map(p => {
          const pt = tasks.filter(t => t.phaseId === p.id);
          const pd = pt.filter(t => t.isDone).length;
          const sel = activePhase === p.id;
          return (
            <TouchableOpacity key={p.id} onPress={() => setActivePhase(p.id)}
              style={[styles.phaseTab, sel && { borderColor: p.color, backgroundColor: p.color + '22' }]}>
              <Text style={[styles.phaseEmoji]}>{p.emoji}</Text>
              <Text style={[styles.phaseTabText, sel && { color: p.color }]} numberOfLines={1}>{p.name}</Text>
              <Text style={[styles.phaseProgress, sel && { color: p.color }]}>{pd}/{pt.length}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Progress */}
      <View style={styles.progressRow}>
        <ProgressBar progress={phaseTasks.length ? done / phaseTasks.length : 0} color={phase?.color} height={5} />
        <Text style={styles.progressText}>{done}/{phaseTasks.length} done</Text>
      </View>

      {/* Task list */}
      <FlatList
        data={phaseTasks}
        keyExtractor={t => t.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 80, gap: 8 }}
        renderItem={({ item }) => (
          <TaskItem task={item} phaseColor={phase?.color}
            onToggle={() => toggle(item)}
            onSeverity={(s) => setSeverity(item, s)}
            onDelete={() => removeTask(item)}
          />
        )}
        ListFooterComponent={
          <TouchableOpacity style={styles.addTaskBtn} onPress={() => setShowAdd(true)}>
            <Ionicons name="add" size={16} color={Colors.textDim} />
            <Text style={styles.addTaskText}>Add Custom Task</Text>
          </TouchableOpacity>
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

function TaskItem({ task, phaseColor, onToggle, onSeverity, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={[styles.taskCard, task.isDone && styles.taskCardDone]}>
      <TouchableOpacity style={styles.taskRow} onPress={() => setExpanded(!expanded)} activeOpacity={0.8}>
        {/* Checkbox */}
        <TouchableOpacity onPress={onToggle}
          style={[styles.checkbox, task.isDone && { backgroundColor: phaseColor, borderColor: phaseColor }]}>
          {task.isDone && <Ionicons name="checkmark" size={12} color="#000" />}
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={[styles.taskLabel, task.isDone && styles.taskDoneText]} numberOfLines={2}>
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
          <Text style={styles.severityLabel}>TAG SEVERITY</Text>
          <View style={styles.severityRow}>
            {SEVERITIES.map(s => {
              const color = Colors.severity[s];
              const sel = task.severity === s;
              return (
                <TouchableOpacity key={s} onPress={() => onSeverity(s)}
                  style={[styles.sevChip, sel && { borderColor: color, backgroundColor: color + '33' }]}>
                  <Text style={[styles.sevText, sel && { color }]}>{s}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity style={styles.deleteTask} onPress={onDelete}>
            <Ionicons name="trash-outline" size={13} color={Colors.red} />
            <Text style={styles.deleteTaskText}>Delete Task</Text>
          </TouchableOpacity>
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
              <Text style={{ color: Colors.textMuted, fontFamily: 'monospace' }}>Cancel</Text>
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
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.accent, fontFamily: 'monospace' },
  targetRow:   { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, maxHeight: 54 },
  targetChip:  { borderWidth: 1, borderColor: Colors.border, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
  targetChipText: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace' },
  phaseRow:    { maxHeight: 68, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  phaseTab:    { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, padding: 8, alignItems: 'center', minWidth: 90, marginVertical: 8 },
  phaseEmoji:  { fontSize: 16 },
  phaseTabText:{ fontSize: 10, color: Colors.textMuted, fontFamily: 'monospace', textAlign: 'center' },
  phaseProgress:{ fontSize: 9, color: Colors.textDim, fontFamily: 'monospace' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: Colors.surface },
  progressText: { fontSize: 11, color: Colors.textDim, fontFamily: 'monospace', minWidth: 60 },
  taskCard: { backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.borderLight, borderRadius: 8, overflow: 'hidden' },
  taskCardDone: { backgroundColor: Colors.surface, borderColor: Colors.border, opacity: 0.65 },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: Colors.borderLight, alignItems: 'center', justifyContent: 'center', marginTop: 1, flexShrink: 0 },
  taskLabel: { fontSize: 13, color: Colors.textPrimary, fontFamily: 'monospace', fontWeight: '500' },
  taskDoneText: { color: Colors.textDim, textDecorationLine: 'line-through' },
  taskMeta: { flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap', alignItems: 'center' },
  taskTool: { fontSize: 10, color: Colors.accent, fontFamily: 'monospace' },
  taskExpanded: { borderTopWidth: 1, borderTopColor: Colors.border, padding: 12, paddingLeft: 42, gap: 8 },
  severityLabel: { fontSize: 9, color: Colors.textDim, letterSpacing: 1, fontFamily: 'monospace' },
  severityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  sevChip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 3, paddingHorizontal: 8, paddingVertical: 3 },
  sevText: { fontSize: 9, color: Colors.textDim, fontFamily: 'monospace' },
  deleteTask: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  deleteTaskText: { fontSize: 11, color: Colors.red, fontFamily: 'monospace' },
  addTaskBtn: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
    padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: Colors.surfaceVariant, marginTop: 4,
  },
  addTaskText: { color: Colors.textDim, fontSize: 12, fontFamily: 'monospace' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000088' },
  modalCard: {
    backgroundColor: Colors.surfaceVariant, borderTopLeftRadius: 16, borderTopRightRadius: 16,
    padding: 20, borderTopWidth: 1, borderColor: Colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', marginBottom: 16 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  modalCancel: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  modalSave: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: Colors.accent, backgroundColor: Colors.accent + '22', alignItems: 'center' },
});
