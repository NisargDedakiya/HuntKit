// src/screens/SettingsScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ScrollView, Share
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { Colors, Typography } from '../theme/colors';
import { getHunterProfile, saveHunterProfile } from '../data/hunterProfile';

const SECURE_KEY = 'anthropic_api_key';

export default function SettingsScreen({ navigation }) {
  const [apiKey, setApiKey] = useState('');
  const [savedKey, setSavedKey] = useState('');
  const [secureText, setSecureText] = useState(true);

  // Hunter Profile states
  const [bugcrowdUsername, setBugcrowdUsername] = useState('');
  const [hackeroneUsername, setHackeroneUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    loadKey();
    loadProfile();
  }, []);

  const onShareApp = async () => {
    try {
      await Share.share({
        message: 'Download HuntKit APK and start hunting! All your program data, notes, and findings are stored 100% offline and secure on your device.\n\nDownload Link: https://expo.dev/@nisargw/huntkit/builds',
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share download link.');
    }
  };

  const loadKey = async () => {
    try {
      const key = await SecureStore.getItemAsync(SECURE_KEY);
      if (key) {
        setSavedKey(key);
        setApiKey(key);
      }
    } catch (err) {
      console.error('Error loading API Key', err);
    }
  };

  const loadProfile = async () => {
    try {
      const profile = await getHunterProfile();
      setBugcrowdUsername(profile.bugcrowdUsername || '');
      setHackeroneUsername(profile.hackeroneUsername || '');
      setFullName(profile.fullName || '');
      setEmail(profile.email || '');
    } catch (err) {
      console.error('Error loading hunter profile', err);
    }
  };

  const onSave = async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      Alert.alert(
        'Remove Key?',
        'Are you sure you want to remove your API key? The AI features will fall back to default or stop working.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: async () => {
            await SecureStore.deleteItemAsync(SECURE_KEY);
            setSavedKey('');
            setApiKey('');
            Alert.alert('Success', 'API Key removed.');
          }}
        ]
      );
      return;
    }

    try {
      await SecureStore.setItemAsync(SECURE_KEY, trimmed);
      setSavedKey(trimmed);
      Alert.alert('Success', 'Anthropic API Key saved securely.');
    } catch (err) {
      Alert.alert('Error', 'Failed to save API key.');
    }
  };

  const onSaveProfile = async () => {
    try {
      await saveHunterProfile({
        bugcrowdUsername: bugcrowdUsername.trim(),
        hackeroneUsername: hackeroneUsername.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
      });
      Alert.alert('Success', 'Hunter profile saved.');
    } catch (err) {
      Alert.alert('Error', 'Failed to save hunter profile.');
    }
  };

  const getMaskedKey = (key) => {
    if (!key) return 'Not configured (using hardcoded fallback)';
    if (key.length <= 11) return '************';
    const first = key.substring(0, 7); // Usually "sk-ant-"
    const last = key.substring(key.length - 4);
    return `${first}****...${last}`;
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* API Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="key-outline" size={18} color={Colors.accent} />
            <Text style={styles.sectionTitle}>API CONFIGURATION</Text>
          </View>
          
          <Text style={styles.label}>ANTHROPIC API KEY</Text>
          
          <View style={styles.inputContainer}>
            <TextInput
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="Paste sk-ant-... key"
              placeholderTextColor={Colors.textDim}
              secureTextEntry={secureText}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity onPress={() => setSecureText(!secureText)} style={styles.eyeBtn}>
              <Ionicons name={secureText ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.hint}>
            Your key is stored locally on your device's secure keychain using hardware-backed encryption.
          </Text>

          <View style={styles.previewContainer}>
            <Text style={styles.previewLabel}>Active Key Preview:</Text>
            <Text style={styles.previewValue}>{getMaskedKey(savedKey)}</Text>
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={onSave}>
            <Ionicons name="save-outline" size={16} color="#000" />
            <Text style={styles.saveBtnText}>Save Key</Text>
          </TouchableOpacity>
        </View>

        {/* Hunter Profile Section */}
        <View style={[styles.section, { marginTop: 20 }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person-outline" size={18} color={Colors.accent} />
            <Text style={styles.sectionTitle}>RESEARCHER IDENTIFICATION</Text>
          </View>

          <Text style={styles.label}>BUGCROWD USERNAME</Text>
          <View style={styles.inputContainer}>
            <TextInput
              value={bugcrowdUsername}
              onChangeText={setBugcrowdUsername}
              placeholder="e.g. bugcrowd_ninja"
              placeholderTextColor={Colors.textDim}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>HACKERONE USERNAME</Text>
          <View style={styles.inputContainer}>
            <TextInput
              value={hackeroneUsername}
              onChangeText={setHackeroneUsername}
              placeholder="e.g. hackerone_pro"
              placeholderTextColor={Colors.textDim}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>FULL NAME (OPTIONAL)</Text>
          <View style={styles.inputContainer}>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g. John Doe"
              placeholderTextColor={Colors.textDim}
              style={styles.input}
              autoCorrect={false}
            />
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>EMAIL (OPTIONAL)</Text>
          <View style={styles.inputContainer}>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="e.g. john@example.com"
              placeholderTextColor={Colors.textDim}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={onSaveProfile}>
            <Ionicons name="save-outline" size={16} color="#000" />
            <Text style={styles.saveBtnText}>Save Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Share Section */}
        <View style={[styles.section, { marginTop: 20 }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="share-social-outline" size={18} color={Colors.accent} />
            <Text style={styles.sectionTitle}>SHARE APPLICATION</Text>
          </View>
          
          <Text style={styles.infoText}>
            Invite other bug hunters to download HuntKit.
          </Text>

          <View style={styles.noticeContainer}>
            <Ionicons name="shield-half-outline" size={16} color={Colors.accent} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.noticeTitle}>Sandbox Data Isolation</Text>
              <Text style={styles.noticeText}>
                All targets, findings, and notes are stored strictly offline on this device's storage. 
                {"\n\n"}
                If you share this app, other users will start with their own completely clean, separate database. No data is synchronized or shared.
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.shareBtn} onPress={onShareApp}>
            <Ionicons name="share-social-outline" size={16} color="#000" />
            <Text style={styles.shareBtnText}>Share APK Download Link</Text>
          </TouchableOpacity>
        </View>

        {/* System Info Section */}
        <View style={[styles.section, { marginTop: 20 }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="shield-checkmark-outline" size={18} color={Colors.purple} />
            <Text style={styles.sectionTitle}>SYSTEM INFO</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>App Name</Text>
            <Text style={styles.infoValue}>HuntKit</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Version</Text>
            <Text style={styles.infoValue}>1.0.0 (Offline-First)</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Model Engine</Text>
            <Text style={styles.infoValue}>Claude 3.5 Sonnet</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', textAlign: 'center', flex: 1 },
  backBtn: { width: 40, justifyContent: 'center' },
  scroll: { padding: 16 },
  section: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  label: {
    fontSize: 10,
    color: Colors.textDim,
    letterSpacing: 1.5,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingRight: 10,
  },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 13,
    fontFamily: 'monospace',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  eyeBtn: {
    padding: 4,
  },
  hint: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'monospace',
    marginTop: 8,
    lineHeight: 16,
  },
  previewContainer: {
    marginTop: 16,
    backgroundColor: Colors.surfaceVariant + '33',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewLabel: {
    fontSize: 10,
    color: Colors.textDim,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  previewValue: {
    fontSize: 11,
    color: Colors.accent,
    fontFamily: 'monospace',
  },
  saveBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    fontFamily: 'monospace',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  infoKey: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
  infoValue: {
    fontSize: 12,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
  },
  infoText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'monospace',
    lineHeight: 18,
    marginBottom: 12,
  },
  noticeContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceVariant + '22',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    gap: 10,
    marginBottom: 16,
  },
  noticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  noticeText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  shareBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    fontFamily: 'monospace',
  },
});
