// src/screens/NotesScreen.js
import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, Alert, ScrollView
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { Colors, Typography } from '../theme/colors';
import { EmptyState } from '../components';
import { getTargets, getNotesForTarget, saveNote, deleteNote } from '../data/storage';
import { NOTE_CATEGORIES } from '../data/framework';
import { Swipeable } from 'react-native-gesture-handler';

export default function NotesScreen({ navigation, route }) {
  const [targets,    setTargets]    = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [notes,      setNotes]      = useState([]);
  const [search,     setSearch]     = useState('');
  const [activeCategory, setActiveCat] = useState(null);
  const swipeableRefs = useRef(new Map());

  useFocusEffect(useCallback(() => {
    (async () => {
      const t = await getTargets();
      setTargets(t);
      
      const targetParam = route.params?.targetId;
      if (targetParam) {
        setSelectedId(targetParam);
        // Clear param so it doesn't lock target change
        navigation.setParams({ targetId: undefined });
      } else if (!selectedId && t.length > 0) {
        setSelectedId(t[0].id);
      }
    })();
  }, [route.params?.targetId]));

  useFocusEffect(useCallback(() => {
    if (selectedId) loadNotes();
  }, [selectedId]));

  const loadNotes = async () => {
    const n = await getNotesForTarget(selectedId);
    setNotes(n);
  };

  const onDelete = (note) => {
    // Close the swipeable card first
    const ref = swipeableRefs.current.get(note.id);
    if (ref) ref.close();

    Alert.alert('Delete Note', `Delete "${note.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteNote(note.id);
        setNotes(prev => prev.filter(n => n.id !== note.id));
      }},
    ]);
  };

  const onTogglePin = async (note) => {
    const updated = { ...note, isPinned: !note.isPinned };
    await saveNote(updated);
    setNotes(prev => prev.map(n => n.id === note.id ? updated : n)
      .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || b.updatedAt - a.updatedAt));
  };

  const filtered = notes.filter(n => {
    const matchCat    = !activeCategory || n.category === activeCategory;
    const matchSearch = !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.body.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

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
        <Text style={styles.headerTitle}>📓 Notes</Text>
        {selectedId && (
          <TouchableOpacity style={styles.addBtn}
            onPress={() => navigation.navigate('AddNote', { targetId: selectedId, onSave: loadNotes })}>
            <Ionicons name="add" size={22} color={Colors.purple} />
          </TouchableOpacity>
        )}
      </View>

      {/* Target selector */}
      {targets.length > 0 && (
        <View style={{ maxHeight: 54 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={styles.targetRow} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}>
            {targets.map(t => {
              const sel = t.id === selectedId;
              return (
                <TouchableOpacity key={t.id} onPress={() => setSelectedId(t.id)}
                  style={[styles.targetChip, sel && { borderColor: Colors.purple, backgroundColor: Colors.purple + '15' }]}>
                  <Text style={[styles.targetChipText, sel && { color: Colors.purple, fontFamily: Typography.fontFamilyBold }]}>{t.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {!selectedId ? (
        <EmptyState emoji="📓" title="No Target Selected" subtitle={"Add a target from Dashboard first"} />
      ) : (
        <>
          {/* Search */}
          <View style={styles.searchRow}>
            <Ionicons name="search" size={16} color={Colors.textMuted} style={{ marginRight: 8 }} />
            <TextInput value={search} onChangeText={setSearch} placeholder="Search notes…"
              placeholderTextColor={Colors.textDim} style={styles.searchInput} />
          </View>

          {/* Category filter */}
          <View style={{ maxHeight: 44 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center', paddingVertical: 6 }}>
              <TouchableOpacity onPress={() => setActiveCat(null)}
                style={[styles.catChip, !activeCategory && { borderColor: Colors.purple, backgroundColor: Colors.purple + '15' }]}>
                <Text style={[styles.catText, !activeCategory && { color: Colors.purple, fontFamily: Typography.fontFamilyBold }]}>All</Text>
              </TouchableOpacity>
              {NOTE_CATEGORIES.map(cat => {
                const sel = activeCategory === cat.key;
                return (
                  <TouchableOpacity key={cat.key} onPress={() => setActiveCat(sel ? null : cat.key)}
                    style={[styles.catChip, sel && { borderColor: Colors.purple, backgroundColor: Colors.purple + '15' }]}>
                    <Text style={[styles.catText, sel && { color: Colors.purple, fontFamily: Typography.fontFamilyBold }]}>{cat.emoji} {cat.key}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {filtered.length === 0 ? (
            <EmptyState emoji="📋" title="No Notes Yet" subtitle={"Tap + to add a note"} />
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={n => n.id}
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
                  <NoteCard note={item} onPin={() => onTogglePin(item)} onDelete={() => onDelete(item)} />
                </Swipeable>
              )}
            />
          )}
        </>
      )}
    </View>
  );
}

function NoteCard({ note, onPin, onDelete }) {
  const cat = NOTE_CATEGORIES.find(c => c.key === note.category);
  return (
    <View style={[styles.noteCard, note.isPinned && styles.noteCardPinned]}>
      <View style={styles.noteTop}>
        <Text style={styles.noteCat}>{cat?.emoji} {note.category.toUpperCase()}</Text>
        <View style={styles.noteActions}>
          <TouchableOpacity onPress={onPin} style={{ padding: 4 }}>
            <Ionicons name={note.isPinned ? 'push-pin' : 'push-pin-outline'} size={14}
              color={note.isPinned ? Colors.amber : Colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onDelete} style={{ padding: 4 }}>
            <Ionicons name="trash-outline" size={14} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.noteTitle} numberOfLines={2}>{note.title}</Text>
      {note.body ? <Text style={styles.noteBody} numberOfLines={4}>{note.body}</Text> : null}
      <Text style={styles.noteDate}>{new Date(note.updatedAt).toLocaleDateString()}</Text>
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
  addBtn: { backgroundColor: Colors.purple + '15', borderWidth: 1, borderColor: Colors.purple + '66', borderRadius: 8, padding: 8 },
  targetRow: { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  targetChip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Colors.surface },
  targetChipText: { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: 13, fontFamily: Typography.fontFamily },
  catChip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  catText: { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily },
  noteCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 14, gap: 6 },
  noteCardPinned: { borderColor: Colors.purple + '77', backgroundColor: Colors.surfaceVariant + '11' },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  noteActions: { flexDirection: 'row', gap: 6 },
  noteCat: { fontSize: 9, color: Colors.textDim, fontFamily: Typography.fontFamilyBold, letterSpacing: 1 },
  noteTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  noteBody: { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily, lineHeight: 18 },
  noteDate: { fontSize: 10, color: Colors.textDim, fontFamily: Typography.mono, marginTop: 4 },
  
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
});
