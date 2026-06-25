// src/data/storage.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PHASES } from './framework';

const KEYS = {
  TARGETS:  'bh_targets',
  TASKS:    'bh_tasks',
  NOTES:    'bh_notes',
  FINDINGS: 'bh_findings',
};

// ─── Generic helpers ─────────────────────────────────────────────────────────

const load = async (key) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

const save = async (key, data) => {
  try { await AsyncStorage.setItem(key, JSON.stringify(data)); } catch {}
};

// ─── Targets ─────────────────────────────────────────────────────────────────

export const getTargets = () => load(KEYS.TARGETS);

export const saveTarget = async (target) => {
  const list = await load(KEYS.TARGETS);
  const idx  = list.findIndex(t => t.id === target.id);
  if (idx >= 0) list[idx] = target; else list.unshift(target);
  await save(KEYS.TARGETS, list);
};

export const deleteTarget = async (id) => {
  const targets  = await load(KEYS.TARGETS);
  const tasks    = await load(KEYS.TASKS);
  const notes    = await load(KEYS.NOTES);
  const findings = await load(KEYS.FINDINGS);
  await save(KEYS.TARGETS,  targets.filter(t => t.id !== id));
  await save(KEYS.TASKS,    tasks.filter(t => t.targetId !== id));
  await save(KEYS.NOTES,    notes.filter(n => n.targetId !== id));
  await save(KEYS.FINDINGS, findings.filter(f => f.targetId !== id));
};

// ─── Tasks ───────────────────────────────────────────────────────────────────

export const getTasks = () => load(KEYS.TASKS);

export const getTasksForTarget = async (targetId) => {
  const all = await load(KEYS.TASKS);
  return all.filter(t => t.targetId === targetId);
};

export const seedTasksForTarget = async (targetId) => {
  const existing = await load(KEYS.TASKS);
  if (existing.some(t => t.targetId === targetId)) return;
  const newTasks = PHASES.flatMap(phase =>
    phase.tasks.map((t, i) => ({
      id:        `${targetId}_${phase.id}_${i}`,
      targetId,
      phaseId:   phase.id,
      label:     t.label,
      tool:      t.tool,
      method:    t.method,
      isDone:    false,
      severity:  null,
      createdAt: Date.now(),
    }))
  );
  await save(KEYS.TASKS, [...existing, ...newTasks]);
};

export const updateTask = async (task) => {
  const all = await load(KEYS.TASKS);
  const idx = all.findIndex(t => t.id === task.id);
  if (idx >= 0) { all[idx] = task; await save(KEYS.TASKS, all); }
};

export const addCustomTask = async (task) => {
  const all = await load(KEYS.TASKS);
  await save(KEYS.TASKS, [...all, task]);
};

export const deleteTask = async (id) => {
  const all = await load(KEYS.TASKS);
  await save(KEYS.TASKS, all.filter(t => t.id !== id));
};

// ─── Notes ───────────────────────────────────────────────────────────────────

export const getNotesForTarget = async (targetId) => {
  const all = await load(KEYS.NOTES);
  return all.filter(n => n.targetId === targetId)
            .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || b.updatedAt - a.updatedAt);
};

export const saveNote = async (note) => {
  const all = await load(KEYS.NOTES);
  const idx = all.findIndex(n => n.id === note.id);
  if (idx >= 0) all[idx] = note; else all.unshift(note);
  await save(KEYS.NOTES, all);
};

export const deleteNote = async (id) => {
  const all = await load(KEYS.NOTES);
  await save(KEYS.NOTES, all.filter(n => n.id !== id));
};

// ─── Findings ────────────────────────────────────────────────────────────────

export const getFindingsForTarget = async (targetId) => {
  const all = await load(KEYS.FINDINGS);
  return targetId
    ? all.filter(f => f.targetId === targetId)
    : all;
};

export const getAllFindings = () => load(KEYS.FINDINGS);

export const saveFinding = async (finding) => {
  const all = await load(KEYS.FINDINGS);
  const idx = all.findIndex(f => f.id === finding.id);
  if (idx >= 0) all[idx] = finding; else all.unshift(finding);
  await save(KEYS.FINDINGS, all);
};

export const deleteFinding = async (id) => {
  const all = await load(KEYS.FINDINGS);
  await save(KEYS.FINDINGS, all.filter(f => f.id !== id));
};
