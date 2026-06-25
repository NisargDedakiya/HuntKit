// src/screens/AddFindingScreen.js
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, Alert, Image, Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { Colors, Typography } from '../theme/colors';
import { SEVERITIES, VULN_TYPES } from '../data/framework';
import { saveFinding } from '../data/storage';
import { BHInput } from './AddTargetScreen';
import * as ImagePicker from 'expo-image-picker';

export default function AddFindingScreen({ navigation, route }) {
  const { targetId } = route.params;

  const [title,       setTitle]       = useState('');
  const [endpoint,    setEndpoint]    = useState('');
  const [parameter,   setParameter]   = useState('');
  const [severity,    setSeverity]    = useState('Medium');
  const [vulnType,    setVulnType]    = useState('Other');
  const [cvss,        setCvss]        = useState('');
  const [steps,       setSteps]       = useState('');
  const [impact,      setImpact]      = useState('');
  const [remediation, setRemediation] = useState('');
  const [showVulns,   setShowVulns]   = useState(false);
  
  // Screenshot attachment state
  const [screenshotUri, setScreenshotUri] = useState(null);

  // CVSS calculator modal state
  const [showCalc, setShowCalc] = useState(false);
  const [calcMetrics, setCalcMetrics] = useState({
    AV: 'N', AC: 'L', PR: 'N', UI: 'N', S: 'U', C: 'N', I: 'N', A: 'N'
  });

  const onSave = async () => {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter a bug title.');
      return;
    }
    const finding = {
      id: uuidv4(), targetId,
      title: title.trim(), description: '',
      endpoint: endpoint.trim(), parameter: parameter.trim(),
      severity, vulnType, cvssScore: parseFloat(cvss) || 0,
      stepsToReproduce: steps.trim(), impact: impact.trim(),
      remediation: remediation.trim(),
      screenshotUri,
      status: 'Found', bountyEarned: 0,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    await saveFinding(finding);
    if (route.params?.onSave) route.params.onSave();
    navigation.goBack();
  };

  const pickImage = () => {
    Alert.alert(
      'Attach Screenshot',
      'Choose source:',
      [
        { text: 'Camera', onPress: handleCamera },
        { text: 'Gallery', onPress: handleGallery },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera permission is required to capture screenshots.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setScreenshotUri(res.assets[0].uri);
    }
  };

  const handleGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Gallery access permission is required.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setScreenshotUri(res.assets[0].uri);
    }
  };

  // CVSS v3.1 Math Functions
  const calculatedCVSS = React.useMemo(() => {
    const weights = {
      AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.20 },
      AC: { L: 0.77, H: 0.44 },
      PR: {
        U: { N: 0.85, L: 0.62, H: 0.27 },
        C: { N: 0.85, L: 0.68, H: 0.50 }
      },
      UI: { N: 0.85, R: 0.62 },
      C: { H: 0.56, L: 0.22, N: 0.0 },
      I: { H: 0.56, L: 0.22, N: 0.0 },
      A: { H: 0.56, L: 0.22, N: 0.0 }
    };

    const av = weights.AV[calcMetrics.AV];
    const ac = weights.AC[calcMetrics.AC];
    const pr = weights.PR[calcMetrics.S][calcMetrics.PR];
    const ui = weights.UI[calcMetrics.UI];
    const c = weights.C[calcMetrics.C];
    const i = weights.I[calcMetrics.I];
    const a = weights.A[calcMetrics.A];

    const exploitability = 8.22 * av * ac * pr * ui;
    const iss = 1 - (1 - c) * (1 - i) * (1 - a);
    
    let impact = 0;
    if (calcMetrics.S === 'U') {
      impact = 6.42 * iss;
    } else {
      impact = 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
    }

    if (impact <= 0) return 0.0;

    let score = 0;
    if (calcMetrics.S === 'U') {
      score = exploitability + impact;
    } else {
      score = 1.08 * (exploitability + impact);
    }

    // Roundup function compliant with spec
    const rounded = Math.min(score, 10);
    const intVal = Math.round(rounded * 100000);
    if (intVal % 10000 === 0) {
      return (intVal / 100000).toFixed(1);
    }
    return ((Math.floor(intVal / 10000) + 1) / 10).toFixed(1);
  }, [calcMetrics]);

  const calcSeverity = React.useMemo(() => {
    const score = parseFloat(calculatedCVSS);
    if (score === 0) return 'None';
    if (score < 4.0) return 'Low';
    if (score < 7.0) return 'Medium';
    if (score < 9.0) return 'High';
    return 'Critical';
  }, [calculatedCVSS]);

  const applyCalcScore = () => {
    setCvss(calculatedCVSS);
    if (calcSeverity !== 'None') {
      setSeverity(calcSeverity);
    }
    setShowCalc(false);
  };

  const renderMetricOptions = (label, key, options) => {
    return (
      <View style={styles.calcField}>
        <Text style={styles.calcFieldLabel}>{label}</Text>
        <View style={styles.calcOptionsRow}>
          {options.map(opt => {
            const isSel = calcMetrics[key] === opt.value;
            return (
              <TouchableOpacity key={opt.value} onPress={() => setCalcMetrics(prev => ({ ...prev, [key]: opt.value }))}
                style={[styles.calcOptChip, isSel && { borderColor: Colors.accent, backgroundColor: Colors.accent + '15' }]}>
                <Text style={[styles.calcOptText, isSel && { color: Colors.accent, fontFamily: Typography.fontFamilyBold }]}>{opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Log Finding</Text>
        <TouchableOpacity onPress={onSave}>
          <Text style={styles.saveBtn}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <BHInput label="Bug Title *" value={title} onChangeText={setTitle} placeholder="e.g. Reflected XSS in search param" />
        <BHInput label="Endpoint / URL" value={endpoint} onChangeText={setEndpoint} placeholder="https://target.com/search" />
        <BHInput label="Vulnerable Parameter" value={parameter} onChangeText={setParameter} placeholder="e.g. q, id, redirect" />

        {/* Severity */}
        <Text style={styles.label}>SEVERITY</Text>
        <View style={styles.severityRow}>
          {SEVERITIES.map(s => {
            const color = Colors.severity[s];
            const sel   = severity === s;
            return (
              <TouchableOpacity key={s} onPress={() => setSeverity(s)}
                style={[styles.sevChip, sel && { borderColor: color, backgroundColor: color + '22' }]}>
                <Text style={[styles.sevText, sel && { color, fontFamily: Typography.fontFamilyBold }]}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Vuln Type */}
        <Text style={styles.label}>VULNERABILITY TYPE</Text>
        <TouchableOpacity style={styles.dropdownBtn} onPress={() => setShowVulns(!showVulns)}>
          <Text style={styles.dropdownValue}>{vulnType}</Text>
          <Ionicons name={showVulns ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textMuted} />
        </TouchableOpacity>
        {showVulns && (
          <View style={styles.dropdownList}>
            {VULN_TYPES.map(v => (
              <TouchableOpacity key={v} onPress={() => { setVulnType(v); setShowVulns(false); }}
                style={[styles.dropdownItem, vulnType === v && { backgroundColor: Colors.red + '15' }]}>
                <Text style={[styles.dropdownItemText, vulnType === v && { color: Colors.red, fontFamily: Typography.fontFamilyBold }]}>{v}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* CVSS Score & Calculator trigger */}
        <View style={styles.cvssRow}>
          <View style={{ flex: 1 }}>
            <BHInput label="CVSS Score (0.0 – 10.0)" value={cvss} onChangeText={setCvss} placeholder="e.g. 7.5" keyboardType="decimal-pad" />
          </View>
          <TouchableOpacity style={styles.calcBtn} onPress={() => setShowCalc(true)}>
            <Ionicons name="calculator-outline" size={16} color={Colors.accent} />
            <Text style={styles.calcBtnText}>Calculate</Text>
          </TouchableOpacity>
        </View>

        {/* Steps */}
        <Text style={styles.label}>STEPS TO REPRODUCE</Text>
        <TextInput value={steps} onChangeText={setSteps}
          placeholder={"1. Go to https://target.com/search\n2. Enter payload in q param\n3. Observe XSS triggered"}
          placeholderTextColor={Colors.textDim} multiline textAlignVertical="top"
          style={[styles.multiInput, { height: 120 }]} />

        {/* Impact */}
        <Text style={[styles.label, { marginTop: 16 }]}>IMPACT</Text>
        <TextInput value={impact} onChangeText={setImpact}
          placeholder="Describe the real-world impact…"
          placeholderTextColor={Colors.textDim} multiline textAlignVertical="top"
          style={[styles.multiInput, { height: 80 }]} />

        {/* Remediation */}
        <Text style={[styles.label, { marginTop: 16 }]}>REMEDIATION</Text>
        <TextInput value={remediation} onChangeText={setRemediation}
          placeholder="Suggested fix…"
          placeholderTextColor={Colors.textDim} multiline textAlignVertical="top"
          style={[styles.multiInput, { height: 80, marginBottom: 18 }]} />

        {/* Screenshot Picker */}
        <Text style={styles.label}>SCREENSHOT ATTACHMENT</Text>
        {screenshotUri ? (
          <View style={styles.screenshotPreviewContainer}>
            <Image source={{ uri: screenshotUri }} style={styles.screenshotPreview} />
            <TouchableOpacity style={styles.removeScreenshotBtn} onPress={() => setScreenshotUri(null)}>
              <Ionicons name="trash-outline" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.attachBtn} onPress={pickImage}>
            <Ionicons name="image-outline" size={16} color={Colors.red} />
            <Text style={styles.attachBtnText}>Attach Screenshot</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* CVSS Modal Calculator */}
      <Modal visible={showCalc} transparent={true} animationType="slide" onRequestClose={() => setShowCalc(false)}>
        <View style={styles.calcModalBg}>
          <View style={styles.calcModalContent}>
            {/* Modal Header */}
            <View style={styles.calcModalHeader}>
              <Text style={styles.calcModalTitle}>🧮 CVSS v3.1 Calculator</Text>
              <TouchableOpacity onPress={() => setShowCalc(false)}>
                <Ionicons name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.calcScroll}>
              {/* Score Display banner */}
              <View style={styles.calcBanner}>
                <Text style={styles.calcBannerScore}>{calculatedCVSS}</Text>
                <Text style={[styles.calcBannerSev, { color: Colors.severity[calcSeverity] || Colors.textMuted }]}>{calcSeverity.toUpperCase()}</Text>
              </View>

              {/* Exploitability Metrics */}
              <Text style={styles.calcGroupTitle}>EXPLOITABILITY METRICS</Text>
              
              {renderMetricOptions('Attack Vector (AV)', 'AV', [
                { label: 'Network', value: 'N' },
                { label: 'Adjacent', value: 'A' },
                { label: 'Local', value: 'L' },
                { label: 'Physical', value: 'P' }
              ])}

              {renderMetricOptions('Attack Complexity (AC)', 'AC', [
                { label: 'Low', value: 'L' },
                { label: 'High', value: 'H' }
              ])}

              {renderMetricOptions('Privileges Required (PR)', 'PR', [
                { label: 'None', value: 'N' },
                { label: 'Low', value: 'L' },
                { label: 'High', value: 'H' }
              ])}

              {renderMetricOptions('User Interaction (UI)', 'UI', [
                { label: 'None', value: 'N' },
                { label: 'Required', value: 'R' }
              ])}

              {/* Scope Metric */}
              <Text style={styles.calcGroupTitle}>SCOPE METRIC</Text>
              
              {renderMetricOptions('Scope (S)', 'S', [
                { label: 'Unchanged', value: 'U' },
                { label: 'Changed', value: 'C' }
              ])}

              {/* Impact Metrics */}
              <Text style={styles.calcGroupTitle}>IMPACT METRICS</Text>

              {renderMetricOptions('Confidentiality (C)', 'C', [
                { label: 'None', value: 'N' },
                { label: 'Low', value: 'L' },
                { label: 'High', value: 'H' }
              ])}

              {renderMetricOptions('Integrity (I)', 'I', [
                { label: 'None', value: 'N' },
                { label: 'Low', value: 'L' },
                { label: 'High', value: 'H' }
              ])}

              {renderMetricOptions('Availability (A)', 'A', [
                { label: 'None', value: 'N' },
                { label: 'Low', value: 'L' },
                { label: 'High', value: 'H' }
              ])}
            </ScrollView>

            <TouchableOpacity style={styles.calcApplyBtn} onPress={applyCalcScore}>
              <Text style={styles.calcApplyText}>Confirm & Apply Score</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  saveBtn:     { fontSize: 14, color: Colors.red, fontWeight: '700', fontFamily: Typography.fontFamilyBold },
  scroll:      { padding: 16, paddingBottom: 60 },
  label:       { fontSize: 10, color: Colors.textDim, letterSpacing: 1.5, fontFamily: Typography.fontFamilyBold, marginBottom: 8 },

  severityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  sevChip: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: Colors.surface,
  },
  sevText: { fontSize: 12, color: Colors.textDim, fontFamily: Typography.fontFamily },

  dropdownBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 8,
  },
  dropdownValue: { fontSize: 13, color: Colors.textPrimary, fontFamily: Typography.fontFamily },
  dropdownList: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, marginBottom: 16, overflow: 'hidden',
  },
  dropdownItem: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  dropdownItemText: { fontSize: 13, color: Colors.textSecondary, fontFamily: Typography.fontFamily },

  multiInput: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10,
    color: Colors.textPrimary, fontSize: 13, fontFamily: Typography.mono,
  },
  
  // CVSS Row
  cvssRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginBottom: 8,
  },
  calcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent + '15',
    borderWidth: 1,
    borderColor: Colors.accent + '55',
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 42,
    marginBottom: 16,
  },
  calcBtnText: {
    fontSize: 12,
    color: Colors.accent,
    fontWeight: 'bold',
    fontFamily: Typography.fontFamilyBold,
  },

  // Screenshot styles
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.red + '11',
    borderWidth: 1,
    borderColor: Colors.red + '55',
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 4,
  },
  attachBtnText: {
    color: Colors.red,
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: Typography.fontFamilyBold,
  },
  screenshotPreviewContainer: {
    position: 'relative',
    width: '100%',
    height: 180,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginTop: 4,
  },
  screenshotPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeScreenshotBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 20,
    padding: 6,
  },

  // CVSS Modal Styles
  calcModalBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  calcModalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '85%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  calcModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  calcModalTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontFamily: Typography.fontFamilyBold,
  },
  calcScroll: {
    padding: 16,
  },
  calcBanner: {
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  calcBannerScore: {
    fontSize: 36,
    fontWeight: 'bold',
    color: Colors.accent,
    fontFamily: Typography.mono,
  },
  calcBannerSev: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: Typography.fontFamilyBold,
    marginTop: 4,
  },
  calcGroupTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Colors.textDim,
    fontFamily: Typography.fontFamilyBold,
    letterSpacing: 1.5,
    marginBottom: 10,
    marginTop: 10,
  },
  calcField: {
    marginBottom: 14,
  },
  calcFieldLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: Typography.fontFamily,
    marginBottom: 6,
  },
  calcOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  calcOptChip: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
  },
  calcOptText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: Typography.fontFamily,
  },
  calcApplyBtn: {
    backgroundColor: Colors.accent,
    marginHorizontal: 16,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  calcApplyText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    fontFamily: Typography.fontFamilyBold,
  },
});
