// src/screens/AddTargetScreen.js
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { Colors, Typography } from '../theme/colors';
import { PLATFORMS, TARGET_STATUSES } from '../data/framework';
import { saveTarget, seedTasksForTarget } from '../data/storage';

export default function AddTargetScreen({ navigation }) {
  const [name,       setName]       = useState('');
  const [scope,      setScope]      = useState('');
  const [programUrl, setProgramUrl] = useState('');
  const [maxBounty,  setMaxBounty]  = useState('');
  const [platform,   setPlatform]   = useState('Bugcrowd');
  const [status,     setStatus]     = useState('Active');

  const onSave = async () => {
    if (!name.trim()) { Alert.alert('Required', 'Program name is required'); return; }
    const target = {
      id: uuidv4(), name: name.trim(), scope: scope.trim(),
      programUrl: programUrl.trim(), maxBounty: parseInt(maxBounty) || 0,
      platform, status, createdAt: Date.now(), lastActiveAt: Date.now(),
    };
    await saveTarget(target);
    await seedTasksForTarget(target.id);

    if (platform === 'Bugcrowd' || platform === 'HackerOne') {
      Alert.alert(
        '⚠️ Researcher Identification Required',
        "Remember to add your X-Bug-Bounty header to all requests for this program. Bugcrowd's SOC must be able to identify you as an authorized researcher.\n\nGo to the target's detail page to copy your identification headers.",
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Target</Text>
        <TouchableOpacity onPress={onSave}>
          <Text style={styles.saveBtn}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <BHInput label="Program Name *" value={name} onChangeText={setName} placeholder="e.g. Acme Corp" />
        <BHInput label="Scope" value={scope} onChangeText={setScope} placeholder="e.g. *.acme.com" />
        <BHInput label="Program URL" value={programUrl} onChangeText={setProgramUrl} placeholder="https://bugcrowd.com/acme" />
        <BHInput label="Max Bounty ($)" value={maxBounty} onChangeText={setMaxBounty} placeholder="5000" keyboardType="numeric" />

        {/* Platform */}
        <Text style={styles.sectionLabel}>PLATFORM</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
          {PLATFORMS.map(p => {
            const sel = platform === p;
            const color = Colors.platform[p] || Colors.textMuted;
            return (
              <TouchableOpacity key={p} onPress={() => setPlatform(p)}
                style={[styles.chip, sel && { borderColor: color, backgroundColor: color + '15' }]}>
                <Text style={[styles.chipText, sel && { color, fontFamily: 'monospace', fontWeight: 'bold' }]}>{p}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Status */}
        <Text style={styles.sectionLabel}>STATUS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
          {TARGET_STATUSES.map(s => {
            const sel = status === s;
            const color = Colors.status[s] || Colors.textMuted;
            return (
              <TouchableOpacity key={s} onPress={() => setStatus(s)}
                style={[styles.chip, sel && { borderColor: color, backgroundColor: color + '15' }]}>
                <Text style={[styles.chipText, sel && { color, fontFamily: 'monospace', fontWeight: 'bold' }]}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Info */}
        <View style={styles.infoCard}>
          <Text style={{ fontSize: 13, color: Colors.accent, fontWeight: '700', fontFamily: 'monospace' }}>ℹ️ Auto-seeded Framework</Text>
          <Text style={{ fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace', marginTop: 6, lineHeight: 18 }}>
            Adding a target automatically populates all 5 framework phases with 41 standard tasks.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function BHInput({ label, value, onChangeText, placeholder, keyboardType, multiline, numberOfLines }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={inputStyles.label}>{label}</Text>
      <TextInput
        value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={Colors.textDim} keyboardType={keyboardType || 'default'}
        multiline={multiline} numberOfLines={numberOfLines}
        style={[inputStyles.input, multiline && { height: 100, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

const inputStyles = StyleSheet.create({
  label: { fontSize: 10, color: Colors.textDim, letterSpacing: 1.2, fontFamily: 'monospace', marginBottom: 8 },
  input: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10,
    color: Colors.textPrimary, fontSize: 13, fontFamily: 'monospace',
  },
});

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  saveBtn: { fontSize: 14, color: Colors.accent, fontWeight: '700', fontFamily: 'monospace' },
  scroll: { padding: 16, paddingBottom: 40 },
  sectionLabel: { fontSize: 10, color: Colors.textDim, letterSpacing: 1.5, fontFamily: 'monospace', marginBottom: 8 },
  chip: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: Colors.surface,
  },
  chipText: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace' },
  infoCard: {
    backgroundColor: Colors.accent + '11', borderWidth: 1, borderColor: Colors.accent + '33',
    borderRadius: 12, padding: 14,
  },
});
