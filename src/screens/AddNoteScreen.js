// src/screens/AddNoteScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { Colors, Typography } from '../theme/colors';
import { NOTE_CATEGORIES } from '../data/framework';
import { saveNote } from '../data/storage';

export default function AddNoteScreen({ navigation, route }) {
  const { targetId } = route.params;
  const [title,    setTitle]    = useState('');
  const [body,     setBody]     = useState('');
  const [category, setCategory] = useState('General');

  const onSave = async () => {
    if (!title.trim()) return;
    const note = {
      id: uuidv4(), targetId, title: title.trim(), body: body.trim(),
      category, isPinned: false, createdAt: Date.now(), updatedAt: Date.now(),
    };
    await saveNote(note);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Note</Text>
        <TouchableOpacity onPress={onSave}>
          <Text style={styles.saveBtn}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Category */}
        <Text style={styles.label}>CATEGORY</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
          {NOTE_CATEGORIES.map(cat => {
            const sel = category === cat.key;
            return (
              <TouchableOpacity key={cat.key} onPress={() => setCategory(cat.key)}
                style={[styles.chip, sel && { borderColor: Colors.purple, backgroundColor: Colors.purple + '15' }]}>
                <Text style={[styles.chipText, sel && { color: Colors.purple, fontFamily: Typography.fontFamilyBold }]}>{cat.emoji} {cat.key}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Title */}
        <Text style={styles.label}>TITLE *</Text>
        <TextInput value={title} onChangeText={setTitle} placeholder="Note title…"
          placeholderTextColor={Colors.textDim} style={styles.titleInput} />

        {/* Body */}
        <Text style={styles.label}>CONTENT</Text>
        <TextInput value={body} onChangeText={setBody} placeholder="Write your notes here…"
          placeholderTextColor={Colors.textDim} multiline style={styles.bodyInput}
          textAlignVertical="top" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  saveBtn: { fontSize: 14, color: Colors.purple, fontWeight: '700', fontFamily: Typography.fontFamilyBold },
  scroll: { padding: 16 },
  label: { fontSize: 10, color: Colors.textDim, letterSpacing: 1.5, fontFamily: Typography.fontFamilyBold, marginBottom: 8 },
  chip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.surface },
  chipText: { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily },
  titleInput: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10,
    color: Colors.textPrimary, fontSize: 15, fontFamily: Typography.fontFamilyBold, marginBottom: 16,
  },
  bodyInput: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10,
    color: Colors.textPrimary, fontSize: 13, fontFamily: Typography.fontFamily, minHeight: 300,
  },
});
