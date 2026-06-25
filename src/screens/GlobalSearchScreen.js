// src/screens/GlobalSearchScreen.js
import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Colors, Typography } from '../theme/colors';
import { getTargets, getAllFindings } from '../data/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function GlobalSearchScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [targets, setTargets] = useState([]);
  const [notes, setNotes] = useState([]);
  const [findings, setFindings] = useState([]);

  const loadData = async () => {
    const t = await getTargets();
    setTargets(t);

    const f = await getAllFindings();
    setFindings(f);

    try {
      const rawNotes = await AsyncStorage.getItem('bh_notes');
      setNotes(rawNotes ? JSON.parse(rawNotes) : []);
    } catch {
      setNotes([]);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const getTargetName = (targetId) => {
    const target = targets.find(t => t.id === targetId);
    return target ? target.name : 'Unknown Target';
  };

  // Global search filtering using useMemo
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matchedTargets = targets
      .filter(t => t.name.toLowerCase().includes(q) || (t.scope && t.scope.toLowerCase().includes(q)))
      .map(t => ({ ...t, searchType: 'target' }));

    const matchedNotes = notes
      .filter(n => n.title.toLowerCase().includes(q) || (n.body && n.body.toLowerCase().includes(q)))
      .map(n => ({ ...n, searchType: 'note' }));

    const matchedFindings = findings
      .filter(f => 
        f.title.toLowerCase().includes(q) || 
        (f.endpoint && f.endpoint.toLowerCase().includes(q)) || 
        (f.vulnType && f.vulnType.toLowerCase().includes(q))
      )
      .map(f => ({ ...f, searchType: 'finding' }));

    return [...matchedTargets, ...matchedNotes, ...matchedFindings];
  }, [query, targets, notes, findings]);

  const renderResultItem = ({ item }) => {
    let icon = 'ellipse-outline';
    let title = '';
    let subtitle = '';
    let badgeColor = Colors.accent;
    let badgeText = '';

    if (item.searchType === 'target') {
      icon = 'target';
      title = item.name;
      subtitle = item.scope ? `Scope: ${item.scope}` : 'No scope defined';
      badgeColor = Colors.accent;
      badgeText = item.platform || 'Target';
    } else if (item.searchType === 'note') {
      icon = 'document-text-outline';
      title = item.title;
      subtitle = `${getTargetName(item.targetId)} · ${item.category || 'General'}`;
      badgeColor = Colors.purple;
      badgeText = 'Note';
    } else if (item.searchType === 'finding') {
      icon = 'bug-outline';
      title = item.title;
      subtitle = `${getTargetName(item.targetId)} · ${item.vulnType || 'Other'} (${item.severity})`;
      badgeColor = Colors.severity[item.severity] || Colors.red;
      badgeText = 'Finding';
    }

    const handlePress = () => {
      if (item.searchType === 'target') {
        navigation.navigate('TargetDetail', { targetId: item.id });
      } else if (item.searchType === 'note') {
        navigation.navigate('Notes', { targetId: item.targetId });
      } else if (item.searchType === 'finding') {
        navigation.navigate('Reports', { targetId: item.targetId });
      }
    };

    return (
      <TouchableOpacity style={styles.card} onPress={handlePress} activeOpacity={0.82}>
        <View style={styles.cardLeft}>
          <View style={[styles.iconWrapper, { backgroundColor: badgeColor + '15' }]}>
            <Ionicons name={icon} size={18} color={badgeColor} />
          </View>
          <View style={styles.cardTextContent}>
            <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
            <Text style={styles.cardSubtitle} numberOfLines={1}>{subtitle}</Text>
          </View>
        </View>
        <View style={[styles.typeBadge, { borderColor: badgeColor, backgroundColor: badgeColor + '15' }]}>
          <Text style={[styles.typeBadgeText, { color: badgeColor }]}>{badgeText}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header Search bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={Colors.textDim} style={styles.searchIcon} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search targets, notes, findings..."
            placeholderTextColor={Colors.textDim}
            style={styles.input}
            autoFocus
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={16} color={Colors.textDim} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => `${item.searchType}_${item.id}`}
        renderItem={renderResultItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          query.trim().length > 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={40} color={Colors.textDim} />
              <Text style={styles.emptyText}>No results found for "{query}"</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="finger-print-outline" size={40} color={Colors.textDim} />
              <Text style={styles.emptyText}>Enter search terms above to query targets, notes, and findings</Text>
            </View>
          )
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    padding: 0,
  },
  clearBtn: {
    padding: 2,
  },
  list: {
    padding: 16,
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTextContent: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontFamily: Typography.fontFamilyBold,
  },
  cardSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: Typography.mono,
  },
  typeBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  typeBadgeText: {
    fontSize: 9,
    fontFamily: Typography.fontFamilyBold,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 12,
  },
  emptyText: {
    color: Colors.textDim,
    fontSize: 12,
    fontFamily: Typography.fontFamily,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 18,
  },
});
