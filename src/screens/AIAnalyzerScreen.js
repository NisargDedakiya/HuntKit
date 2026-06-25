// src/screens/AIAnalyzerScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { Colors, Typography } from '../theme/colors';
import { PLATFORMS } from '../data/framework';
import { analyzeProgramScope, saveAnalysis, getAnalyses, deleteAnalysis } from '../data/aiService';

export default function AIAnalyzerScreen({ navigation }) {
  const [programName, setProgramName] = useState('');
  const [programUrl,  setProgramUrl]  = useState('');
  const [platform,    setPlatform]    = useState('Bugcrowd');
  const [scopeText,   setScopeText]   = useState('');
  const [loading,     setLoading]     = useState(false);
  const [loadingMsg,  setLoadingMsg]  = useState('');
  const [analyses,    setAnalyses]    = useState([]);
  const [tab,         setTab]         = useState('new'); // 'new' | 'history'

  useFocusEffect(useCallback(() => {
    getAnalyses().then(setAnalyses);
  }, []));

  const onAnalyze = async () => {
    if (!scopeText.trim()) {
      Alert.alert('Scope Required', 'Please paste the program scope and rules text.');
      return;
    }
    if (!programName.trim()) {
      Alert.alert('Program Name Required', 'Enter the program name.');
      return;
    }

    setLoading(true);
    setLoadingMsg('🔍 Sending scope to Claude AI...');

    try {
      setTimeout(() => setLoadingMsg('🧠 Analyzing attack surface...'),   2000);
      setTimeout(() => setLoadingMsg('🎯 Generating attack paths...'),     5000);
      setTimeout(() => setLoadingMsg('📋 Building todo list & framework...'), 9000);
      setTimeout(() => setLoadingMsg('🔧 Selecting tools...'),             13000);

      const result = await analyzeProgramScope({ programName, programUrl, platform, scopeText });

      const analysis = {
        id:          uuidv4(),
        programName: programName.trim(),
        programUrl:  programUrl.trim(),
        platform,
        scopeText:   scopeText.trim(),
        createdAt:   Date.now(),
        ...result,
      };

      await saveAnalysis(analysis);
      setAnalyses(prev => [analysis, ...prev]);

      setLoading(false);
      navigation.navigate('AIResult', { analysisId: analysis.id });
    } catch (err) {
      setLoading(false);
      Alert.alert('Analysis Failed', err.message || 'Unknown error. Check your API key and internet connection.');
    }
  };

  const onDelete = (id) => {
    Alert.alert('Delete Analysis', 'Remove this analysis?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteAnalysis(id);
        setAnalyses(prev => prev.filter(a => a.id !== id));
      }},
    ]);
  };

  if (loading) return <LoadingScreen message={loadingMsg} />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🤖 AI Analyzer</Text>
        <Text style={styles.headerSub}>Paste scope → get full hunt plan</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {['new', 'history'].map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)}
            style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'new' ? '+ New Analysis' : `📂 History (${analyses.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'new' ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scroll}>

            {/* Info banner */}
            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>💡 How it works</Text>
              <Text style={styles.infoText}>
                1. Go to the Bugcrowd / HackerOne program page{'\n'}
                2. Copy the full scope, rules & target list{'\n'}
                3. Paste it below → Claude AI generates a complete hunt plan
              </Text>
            </View>

            {/* Program Name */}
            <AIInput label="PROGRAM NAME *" value={programName} onChangeText={setProgramName} placeholder="e.g. Tesla, Shopify, GitLab" />

            {/* Program URL */}
            <View style={{ marginBottom: 14 }}>
              <Text style={inputStyles.label}>PROGRAM URL</Text>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <TextInput
                  value={programUrl}
                  onChangeText={setProgramUrl}
                  placeholder="https://bugcrowd.com/tesla"
                  placeholderTextColor={Colors.textDim}
                  style={[inputStyles.input, { flex: 1 }]}
                />
                <TouchableOpacity
                  style={styles.browseBtn}
                  onPress={async () => {
                    const url = programUrl.trim();
                    if (!url) {
                      Alert.alert('URL Required', 'Please enter a URL first to browse.');
                      return;
                    }
                    try {
                      const cleanUrl = url.match(/^https?:\/\//i) ? url : `https://${url}`;
                      await WebBrowser.openBrowserAsync(cleanUrl);
                    } catch (err) {
                      Alert.alert('Error', 'Could not open URL.');
                    }
                  }}
                >
                  <Ionicons name="earth" size={14} color={Colors.accent} />
                  <Text style={styles.browseBtnText}>Browse</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Platform */}
            <Text style={styles.label}>PLATFORM</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {PLATFORMS.map(p => {
                const sel   = platform === p;
                const color = Colors.platform[p] || Colors.textMuted;
                return (
                  <TouchableOpacity key={p} onPress={() => setPlatform(p)}
                    style={[styles.chip, sel && { borderColor: color, backgroundColor: color + '15' }]}>
                    <Text style={[styles.chipText, sel && { color, fontFamily: Typography.fontFamilyBold }]}>{p}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Scope text */}
            <Text style={styles.label}>SCOPE & RULES * (paste from program page)</Text>
            <TextInput
              value={scopeText}
              onChangeText={setScopeText}
              placeholder={"Paste the full program scope here...\n\nInclude:\n• In-scope targets\n• Out-of-scope items\n• Rules of engagement\n• Bounty ranges\n• Special instructions"}
              placeholderTextColor={Colors.textDim}
              multiline
              textAlignVertical="top"
              style={styles.scopeInput}
            />
            <Text style={styles.charCount}>{scopeText.length} characters pasted</Text>

            {/* Analyze button */}
            <TouchableOpacity style={styles.analyzeBtn} onPress={onAnalyze} activeOpacity={0.8}>
              <Ionicons name="flash" size={20} color="#000" />
              <Text style={styles.analyzeBtnText}>Analyze with Claude AI</Text>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        /* History */
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 80 }]}>
          {analyses.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 48 }}>🤖</Text>
              <Text style={styles.emptyTitle}>No Analyses Yet</Text>
              <Text style={styles.emptySubtitle}>Analyze a program to see results here</Text>
            </View>
          ) : (
            analyses.map(a => (
              <AnalysisCard
                key={a.id} analysis={a}
                onOpen={() => navigation.navigate('AIResult', { analysisId: a.id })}
                onDelete={() => onDelete(a.id)}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function AIInput({ label, value, onChangeText, placeholder }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={inputStyles.label}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={Colors.textDim} style={inputStyles.input} />
    </View>
  );
}

function AnalysisCard({ analysis, onOpen, onDelete }) {
  const diffColor = {
    Beginner: Colors.green, Intermediate: Colors.amber,
    Advanced: Colors.orange, Expert: Colors.red,
  }[analysis.difficultyLevel] || Colors.textMuted;

  return (
    <TouchableOpacity onPress={onOpen} style={styles.analysisCard} activeOpacity={0.82}>
      <View style={styles.analysisTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.analysisName}>{analysis.programName}</Text>
          <Text style={styles.analysisPlatform}>{analysis.platform} · {new Date(analysis.createdAt).toLocaleDateString()}</Text>
        </View>
        <TouchableOpacity onPress={onDelete} style={{ padding: 4 }}>
          <Ionicons name="trash-outline" size={16} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {analysis.summary ? (
        <Text style={styles.analysisSummary} numberOfLines={2}>{analysis.summary}</Text>
      ) : null}

      <View style={styles.analysisTags}>
        {analysis.difficultyLevel && (
          <View style={[styles.tag, { borderColor: diffColor, backgroundColor: diffColor + '15' }]}>
            <Text style={[styles.tagText, { color: diffColor, fontFamily: Typography.fontFamilyBold }]}>{analysis.difficultyLevel}</Text>
          </View>
        )}
        {analysis.attackPaths?.length > 0 && (
          <View style={styles.tag}>
            <Text style={styles.tagText}>🗺️ {analysis.attackPaths.length} paths</Text>
          </View>
        )}
        {analysis.todoList?.length > 0 && (
          <View style={styles.tag}>
            <Text style={styles.tagText}>✅ {analysis.todoList.length} tasks</Text>
          </View>
        )}
        {analysis.toolStack?.length > 0 && (
          <View style={styles.tag}>
            <Text style={styles.tagText}>🔧 {analysis.toolStack.length} tools</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function LoadingScreen({ message }) {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={Colors.accent} />
      <Text style={styles.loadingTitle}>AI is analyzing...</Text>
      <Text style={styles.loadingMsg}>{message}</Text>
      <Text style={styles.loadingHint}>This takes 15–30 seconds</Text>
      <View style={styles.loadingSteps}>
        {['Parse scope & targets', 'Identify attack surface', 'Generate attack paths', 'Build todo list', 'Select tools', 'Create framework'].map((step, i) => (
          <Text key={i} style={styles.loadingStep}>{'  '}▸ {step}</Text>
        ))}
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const inputStyles = StyleSheet.create({
  label: { fontSize: 10, color: Colors.textDim, letterSpacing: 1.2, fontFamily: Typography.fontFamilyBold, marginBottom: 6 },
  input: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10,
    color: Colors.textPrimary, fontSize: 13, fontFamily: Typography.fontFamily,
  },
});

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.bg },
  header: {
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  headerSub:   { fontSize: 11, color: Colors.textMuted, fontFamily: Typography.fontFamily, marginTop: 2 },

  tabs: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.accent },
  tabText: { fontSize: 13, color: Colors.textDim, fontFamily: Typography.fontFamilyBold },
  tabTextActive: { color: Colors.accent, fontWeight: '700' },

  scroll: { padding: 16 },

  infoBanner: {
    backgroundColor: Colors.accent + '11', borderWidth: 1, borderColor: Colors.accent + '33',
    borderRadius: 12, padding: 14, marginBottom: 18,
  },
  infoTitle: { fontSize: 13, color: Colors.accent, fontWeight: '700', fontFamily: Typography.fontFamilyBold, marginBottom: 6 },
  infoText:  { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily, lineHeight: 18 },

  label: { fontSize: 10, color: Colors.textDim, letterSpacing: 1.2, fontFamily: Typography.fontFamilyBold, marginBottom: 8 },
  chip: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 8, marginRight: 8,
    backgroundColor: Colors.surface,
  },
  chipText: { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily },

  scopeInput: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12,
    color: Colors.textPrimary, fontSize: 13, fontFamily: Typography.mono,
    minHeight: 200, textAlignVertical: 'top',
  },
  charCount: { fontSize: 10, color: Colors.textDim, fontFamily: Typography.mono, textAlign: 'right', marginTop: 4, marginBottom: 20 },

  analyzeBtn: {
    backgroundColor: Colors.accent, borderRadius: 10, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    marginBottom: 40,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  analyzeBtnText: { fontSize: 15, fontWeight: '700', color: '#000', fontFamily: Typography.fontFamilyBold },
  browseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent + '15',
    borderWidth: 1,
    borderColor: Colors.accent + '66',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  browseBtnText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: Typography.fontFamilyBold,
  },

  // Analysis card
  analysisCard: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, padding: 16, marginBottom: 10, gap: 8,
  },
  analysisTop:     { flexDirection: 'row', alignItems: 'flex-start' },
  analysisName:    { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  analysisPlatform:{ fontSize: 10, color: Colors.textDim, fontFamily: Typography.fontFamily, marginTop: 2 },
  analysisSummary: { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily, lineHeight: 18 },
  analysisTags:    { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tag: { borderWidth: 1, borderColor: Colors.border, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: Colors.surfaceVariant + '33' },
  tagText: { fontSize: 10, color: Colors.textSecondary, fontFamily: Typography.fontFamilyBold },

  // Loading
  loadingContainer: {
    flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32,
  },
  loadingTitle: { fontSize: 20, fontWeight: '700', color: Colors.accent, fontFamily: Typography.fontFamilyBold, marginTop: 20 },
  loadingMsg:   { fontSize: 14, color: Colors.textSecondary, fontFamily: Typography.fontFamily, marginTop: 10, textAlign: 'center' },
  loadingHint:  { fontSize: 11, color: Colors.textDim, fontFamily: Typography.fontFamily, marginTop: 6 },
  loadingSteps: { marginTop: 28, alignSelf: 'flex-start', gap: 8, paddingLeft: 24 },
  loadingStep:  { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily },

  // Empty
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary, fontFamily: Typography.fontFamilyBold },
  emptySubtitle: { fontSize: 12, color: Colors.textDim, fontFamily: Typography.fontFamily, textAlign: 'center' },
});
