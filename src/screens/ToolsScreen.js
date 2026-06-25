// src/screens/ToolsScreen.js
import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Alert, Clipboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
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
      !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.cmd.toLowerCase().includes(search.toLowerCase())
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
        <Text style={styles.headerTitle}>🧰 Tools</Text>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item, i) => String(i)}
        contentContainerStyle={{ padding: 14, paddingBottom: 80 }}
        renderItem={({ item }) => {
          if (item.type === 'search') return (
            <View style={styles.searchRow}>
              <Ionicons name="search" size={16} color={Colors.textDim} style={{ marginRight: 8 }} />
              <TextInput value={search} onChangeText={setSearch} placeholder="Search tools…"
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
                    <Ionicons name={wasCopied ? 'checkmark' : 'copy-outline'} size={15}
                      color={wasCopied ? Colors.green : Colors.textDim} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.toolCmd} selectable>{item.tool.cmd}</Text>
              </View>
            );
          }

          if (item.type === 'onelinersHeader') return (
            <View style={{ marginTop: 16 }}>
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
                    <Ionicons name={wasCopied ? 'checkmark' : 'copy-outline'} size={15}
                      color={wasCopied ? Colors.green : Colors.textDim} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.toolCmd} selectable>{item.ol.cmd}</Text>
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
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.purple, fontFamily: 'monospace' },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 16,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontSize: 13, fontFamily: 'monospace' },
  toolCard: {
    backgroundColor: Colors.surfaceVariant, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, padding: 12, marginBottom: 6, gap: 6,
  },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toolName: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, fontFamily: 'monospace' },
  toolCmd:  { fontSize: 11, color: Colors.accent, fontFamily: 'monospace' },
  copyBtn:  { padding: 4 },
  onelinerCard: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.purple + '44',
    borderRadius: 8, padding: 12, marginBottom: 6, gap: 6,
  },
  onelinerTitle: { fontSize: 12, fontWeight: '600', color: Colors.purple, fontFamily: 'monospace', flex: 1 },
});
