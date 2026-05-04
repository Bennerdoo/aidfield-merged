import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { theme } from '../theme';
import { getHistory } from '../database/db';
import { HistoryEntry } from '../types';

export default function HistoryScreen() {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFocused) return;
    (async () => {
      setLoading(true);
      setHistory(await getHistory());
      setLoading(false);
    })();
  }, [isFocused]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Recent Activity</Text>
        <Text style={styles.sub}>{history.length} item{history.length !== 1 ? 's' : ''}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {history.length === 0
          ? (
            <View style={styles.emptyBox}>
              <Ionicons name="time-outline" size={48} color={theme.colors.border} />
              <Text style={styles.emptyText}>No history yet.</Text>
              <Text style={styles.emptySub}>Scenarios you view and AI analyses will appear here.</Text>
            </View>
          )
          : history.map(entry => {
            const isAI = entry.response_type === 'ai';
            const iconColor = isAI ? theme.colors.aiPurple : '#1976D2';
            return (
              <TouchableOpacity
                key={entry.id}
                style={styles.card}
                onPress={() => {
                  if (isAI && entry.ai_analysis) {
                    navigation.navigate('Scenario', { aiData: JSON.parse(entry.ai_analysis) });
                  } else if (entry.scenario_id) {
                    navigation.navigate('Scenario', { scenarioId: entry.scenario_id });
                  }
                }}
              >
                <View style={[styles.iconBox, { backgroundColor: iconColor }]}>
                  <Ionicons name={isAI ? 'pulse' : 'book'} size={20} color="#FFF" />
                </View>
                <View style={styles.info}>
                  <Text style={styles.entryTitle} numberOfLines={1}>
                    {entry.query_text || (isAI ? 'AI Analysis' : 'Scenario Viewed')}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.dateText}>
                      {new Date(entry.started_at).toLocaleDateString()}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: isAI ? '#EDE7F6' : '#E3F2FD' }]}>
                      <Text style={[styles.badgeText, { color: iconColor }]}>{isAI ? 'AI' : 'Offline'}</Text>
                    </View>
                  </View>
                </View>
                <Ionicons
                  name={entry.is_bookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={entry.is_bookmarked ? theme.colors.warning : theme.colors.border}
                />
              </TouchableOpacity>
            );
          })
        }
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 54, paddingHorizontal: 16, paddingBottom: 16, backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  title: { fontSize: 22, fontFamily: theme.typography.bold, color: theme.colors.text },
  sub: { fontSize: 11, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, marginTop: 2 },
  scroll: { padding: 16 },
  emptyBox: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: theme.typography.bold, color: theme.colors.textSecondary },
  emptySub: { fontSize: 12, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, textAlign: 'center', paddingHorizontal: 40 },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', elevation: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  info: { flex: 1 },
  entryTitle: { fontSize: 13, fontFamily: theme.typography.bold, color: theme.colors.text, marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateText: { fontSize: 11, fontFamily: theme.typography.regular, color: theme.colors.textSecondary },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 9, fontFamily: theme.typography.bold },
});
