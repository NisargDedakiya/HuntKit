// src/screens/ToolsScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Clipboard } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../theme/colors';
import { SectionHeader } from '../components';
import { TOOLS_REFERENCE, ONELINERS } from '../data/framework';
import { getHunterProfile, generateBugcrowdHeader, generateHackerOneHeader, generateCurlFlag, generateBurpHeader } from '../data/hunterProfile';

export default function ToolsScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(null);
  const [profile, setProfile] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  useFocusEffect(
    useCallback(() => {
      getHunterProfile().then(setProfile);
    }, [])
  );

  const copy = (cmd, key) => {
    Clipboard.setString(cmd);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const copyText = (text, key) => {
    Clipboard.setString(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Filter tools
  const filtered = TOOLS_REFERENCE.map(cat => ({
    ...cat,
    tools: cat.tools.filter(t =>
      !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.cmd.toLowerCase().includes(search.toLowerCase()) || (t.desc && t.desc.toLowerCase().includes(search.toLowerCase()))
    ),
  })).filter(cat => cat.tools.length > 0);

  const data = [
    { type: 'search' },
    { type: 'researcherId' },
    ...filtered.flatMap(cat => [
      { type: 'catHeader', category: cat.category },
      ...cat.tools.map(tool => ({ type: 'tool', tool, category: cat.category })),
    ]),
    { type: 'onelinersHeader' },
    ...ONELINERS.map(ol => ({ type: 'oneliner', ol })),
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🧰 Tools Reference</Text>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item, i) => String(i)}
        contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
        renderItem={({ item }) => {
          if (item.type === 'search') return (
            <View style={styles.searchRow}>
              <Ionicons name="search" size={16} color={Colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput value={search} onChangeText={setSearch} placeholder="Search tools and commands…"
                placeholderTextColor={Colors.textDim} style={styles.searchInput} />
            </View>
          );

          if (item.type === 'researcherId') {
            if (!profile) return null;
            const hasBc = !!profile.bugcrowdUsername;
            const hasH1 = !!profile.hackeroneUsername;
            const hasAny = hasBc || hasH1;

            return (
              <View style={styles.idCard}>
                <View style={styles.idHeader}>
                  <Ionicons name="card-outline" size={18} color={Colors.accent} />
                  <Text style={styles.idTitle}>🪪 RESEARCHER IDENTIFICATION</Text>
                </View>

                {!hasAny ? (
                  <TouchableOpacity style={styles.warningContainer} onPress={() => navigation.navigate('Settings')}>
                    <Text style={styles.warningText}>
                      ⚠️ No usernames set. Tap here to configure in Settings to generate identification headers.
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ gap: 8, marginTop: 10 }}>
                    {/* Usernames */}
                    <View style={styles.usernameRow}>
                      {hasBc && <Text style={styles.usernameText}>Bugcrowd: {profile.bugcrowdUsername}</Text>}
                      {hasH1 && <Text style={[styles.usernameText, hasBc && { marginLeft: 16 }]}>HackerOne: {profile.hackeroneUsername}</Text>}
                    </View>

                    {/* Formats */}
                    {hasBc && (
                      <View style={styles.formatBlock}>
                        <View style={styles.formatHeader}>
                          <Text style={styles.formatTitle}>Bugcrowd Header</Text>
                          <TouchableOpacity onPress={() => copyText(generateBugcrowdHeader('program', profile.bugcrowdUsername), 'bc')} style={styles.miniCopy}>
                            <Ionicons name={copiedKey === 'bc' ? 'checkmark' : 'copy-outline'} size={12} color={copiedKey === 'bc' ? Colors.green : Colors.accent} />
                            <Text style={[styles.miniCopyText, { color: copiedKey === 'bc' ? Colors.green : Colors.accent }]}>{copiedKey === 'bc' ? 'Copied' : 'Copy'}</Text>
                          </TouchableOpacity>
                        </View>
                        <Text style={styles.formatValue} selectable>{generateBugcrowdHeader('program', profile.bugcrowdUsername)}</Text>
                      </View>
                    )}

                    {hasH1 && (
                      <View style={styles.formatBlock}>
                        <View style={styles.formatHeader}>
                          <Text style={styles.formatTitle}>HackerOne Header</Text>
                          <TouchableOpacity onPress={() => copyText(generateHackerOneHeader('program', profile.hackeroneUsername), 'h1')} style={styles.miniCopy}>
                            <Ionicons name={copiedKey === 'h1' ? 'checkmark' : 'copy-outline'} size={12} color={copiedKey === 'h1' ? Colors.green : Colors.accent} />
                            <Text style={[styles.miniCopyText, { color: copiedKey === 'h1' ? Colors.green : Colors.accent }]}>{copiedKey === 'h1' ? 'Copied' : 'Copy'}</Text>
                          </TouchableOpacity>
                        </View>
                        <Text style={styles.formatValue} selectable>{generateHackerOneHeader('program', profile.hackeroneUsername)}</Text>
                      </View>
                    )}

                    {/* curl flag */}
                    <View style={styles.formatBlock}>
                      <View style={styles.formatHeader}>
                        <Text style={styles.formatTitle}>curl command flag</Text>
                        <TouchableOpacity onPress={() => copyText(generateCurlFlag('program', hasBc ? 'bugcrowd' : 'hackerone', hasBc ? profile.bugcrowdUsername : profile.hackeroneUsername), 'curl_flag')} style={styles.miniCopy}>
                          <Ionicons name={copiedKey === 'curl_flag' ? 'checkmark' : 'copy-outline'} size={12} color={copiedKey === 'curl_flag' ? Colors.green : Colors.accent} />
                          <Text style={[styles.miniCopyText, { color: copiedKey === 'curl_flag' ? Colors.green : Colors.accent }]}>{copiedKey === 'curl_flag' ? 'Copied' : 'Copy'}</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.formatValue} selectable>
                        curl {generateCurlFlag('program', hasBc ? 'bugcrowd' : 'hackerone', hasBc ? profile.bugcrowdUsername : profile.hackeroneUsername)} https://target.com/api
                      </Text>
                    </View>

                    {/* Burp Suite instructions */}
                    <View style={styles.formatBlock}>
                      <View style={styles.formatHeader}>
                        <Text style={styles.formatTitle}>Burp Suite Header Instruction</Text>
                        <TouchableOpacity onPress={() => copyText(generateBurpHeader('program', hasBc ? 'bugcrowd' : 'hackerone', hasBc ? profile.bugcrowdUsername : profile.hackeroneUsername), 'burp_flag')} style={styles.miniCopy}>
                          <Ionicons name={copiedKey === 'burp_flag' ? 'checkmark' : 'copy-outline'} size={12} color={copiedKey === 'burp_flag' ? Colors.green : Colors.accent} />
                          <Text style={[styles.miniCopyText, { color: copiedKey === 'burp_flag' ? Colors.green : Colors.accent }]}>{copiedKey === 'burp_flag' ? 'Copied' : 'Copy'}</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.formatValue} selectable>
                        Add to Proxy / Options / Match and Replace or Extender session handler rule:{"\n"}
                        {generateBurpHeader('program', hasBc ? 'bugcrowd' : 'hackerone', hasBc ? profile.bugcrowdUsername : profile.hackeroneUsername)}
                      </Text>
                    </View>

                    <Text style={styles.infoBoxText}>
                      💡 Why this matters: Custom research headers allow platform Security Operations Centers (SOCs) to identify you as an authorized bounty hunter, avoiding legal issues or IP blocking during your active scan engagements.
                    </Text>
                  </View>
                )}
              </View>
            );
          }

          if (item.type === 'catHeader') return <SectionHeader title={item.category} />;

          if (item.type === 'tool') {
            const key = `${item.category}:${item.tool.name}`;
            const wasCopied = copied === key;
            return (
              <View style={styles.toolCard}>
                <View style={styles.toolRow}>
                  <Text style={styles.toolName}>{item.tool.name}</Text>
                  <TouchableOpacity onPress={() => copy(item.tool.cmd, key)} style={styles.copyBtn}>
                    <Ionicons name={wasCopied ? 'checkmark-circle' : 'copy-outline'} size={16}
                      color={wasCopied ? Colors.green : Colors.accent} />
                  </TouchableOpacity>
                </View>
                {item.tool.desc && (
                  <Text style={styles.toolDesc}>{item.tool.desc}</Text>
                )}
                <View style={styles.cmdContainer}>
                  <Text style={styles.toolCmd} selectable>{item.tool.cmd}</Text>
                </View>
              </View>
            );
          }

          if (item.type === 'onelinersHeader') return (
            <View style={{ marginTop: 20 }}>
              <SectionHeader title="⚡ One-liner Chains" />
            </View>
          );

          if (item.type === 'oneliner') {
            const key = `oneliner:${item.ol.title}`;
            const wasCopied = copied === key;
            return (
              <View style={styles.onelinerCard}>
                <View style={styles.toolRow}>
                  <Text style={styles.onelinerTitle}>{item.ol.title}</Text>
                  <TouchableOpacity onPress={() => copy(item.ol.cmd, key)} style={styles.copyBtn}>
                    <Ionicons name={wasCopied ? 'checkmark-circle' : 'copy-outline'} size={16}
                      color={wasCopied ? Colors.green : Colors.purple} />
                  </TouchableOpacity>
                </View>
                <View style={styles.cmdContainer}>
                  <Text style={styles.toolCmd} selectable>{item.ol.cmd}</Text>
                </View>
              </View>
            );
          }
          return null;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    backgroundColor: Colors.surface, paddingHorizontal: 16,
    paddingTop: 52, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 16,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: 13, fontFamily: 'monospace' },
  toolCard: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, padding: 14, marginBottom: 8, gap: 6,
  },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toolName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', fontWeight: 'bold' },
  toolDesc: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace', lineHeight: 17, marginBottom: 2 },
  cmdContainer: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight + '22',
    marginTop: 4,
  },
  toolCmd:  { fontSize: 11, color: Colors.accent, fontFamily: 'monospace', lineHeight: 16 },
  copyBtn:  { padding: 4 },
  onelinerCard: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, padding: 14, marginBottom: 8, gap: 8,
  },
  onelinerTitle: { fontSize: 13, fontWeight: '700', color: Colors.purple, fontFamily: 'monospace', fontWeight: 'bold', flex: 1 },

  // Researcher Identification styles
  idCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  idHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 8,
  },
  idTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
    fontFamily: 'monospace',
    letterSpacing: 1.2,
  },
  warningContainer: {
    marginTop: 10,
    backgroundColor: Colors.amber + '15',
    borderWidth: 1,
    borderColor: Colors.amber + '33',
    borderRadius: 8,
    padding: 12,
  },
  warningText: {
    color: Colors.amber,
    fontSize: 11,
    fontFamily: 'monospace',
    lineHeight: 16,
    textAlign: 'center',
  },
  usernameRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  usernameText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  formatBlock: {
    backgroundColor: Colors.surfaceVariant,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  formatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  formatTitle: {
    fontSize: 9,
    color: Colors.textDim,
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  miniCopy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniCopyText: {
    fontSize: 9,
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  formatValue: {
    fontSize: 10,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
    lineHeight: 14,
  },
  infoBoxText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'monospace',
    lineHeight: 15,
    marginTop: 6,
  },
});
