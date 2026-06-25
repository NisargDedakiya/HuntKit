// src/screens/ToolsScreen.js
import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Clipboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../theme/colors';
import { SectionHeader } from '../components';
import { TOOLS_REFERENCE, ONELINERS } from '../data/framework';

export default function ToolsScreen() {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(null);

  const copy = (cmd, key) => {
    Clipboard.setString(cmd);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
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
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 16,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: 13, fontFamily: Typography.fontFamily },
  toolCard: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, padding: 14, marginBottom: 8, gap: 6,
  },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toolName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, fontFamily: Typography.fontFamilyBold },
  toolDesc: { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamily, lineHeight: 17, marginBottom: 2 },
  cmdContainer: {
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight + '22',
    marginTop: 4,
  },
  toolCmd:  { fontSize: 11, color: Colors.accent, fontFamily: Typography.mono, lineHeight: 16 },
  copyBtn:  { padding: 4 },
  onelinerCard: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, padding: 14, marginBottom: 8, gap: 8,
  },
  onelinerTitle: { fontSize: 13, fontWeight: '700', color: Colors.purple, fontFamily: Typography.fontFamilyBold, flex: 1 },
});
