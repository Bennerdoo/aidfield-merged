import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { getScenariosByCategory } from '../database/db';
import { Scenario } from '../types';

function urgencyColor(level: string) {
  if (level === 'critical') return theme.colors.urgencyRed;
  if (level === 'high') return theme.colors.urgencyAmber;
  if (level === 'medium') return '#795548';
  return theme.colors.success;
}

export default function CategoryScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { categoryId, categoryName } = route.params || {};
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const data = await getScenariosByCategory(categoryId);
      setScenarios(data);
      setLoading(false);
    })();
  }, [categoryId]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>{categoryName}</Text>
          <Text style={styles.headerSub}>{scenarios.length} scenario{scenarios.length !== 1 ? 's' : ''}</Text>
        </View>
      </View>

      {loading
        ? <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 60 }} />
        : (
          <FlatList
            data={scenarios}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const uc = urgencyColor(item.urgency_level);
              return (
                <TouchableOpacity
                  style={[styles.card, { borderLeftColor: uc }]}
                  onPress={() => navigation.navigate('Scenario', { scenarioId: item.id })}
                  activeOpacity={0.75}
                >
                  <View style={[styles.iconBox, { backgroundColor: uc + '22' }]}>
                    <Ionicons name="medkit" size={22} color={uc} />
                  </View>
                  <View style={styles.cardText}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: uc + '22' }]}>
                    <Text style={[styles.badgeText, { color: uc }]}>{item.urgency_level.toUpperCase()}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.border} />
                </TouchableOpacity>
              );
            }}
          />
        )
      }
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.dark, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  backBtn: { marginRight: 12, padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: theme.typography.bold, color: '#FFF' },
  headerSub: { fontSize: 11, fontFamily: theme.typography.regular, color: 'rgba(255,255,255,0.6)', marginTop: 1 },
  list: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: theme.colors.surface, borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 4, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  iconBox: { width: 42, height: 42, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 14, fontFamily: theme.typography.bold, color: theme.colors.text },
  cardDesc: { fontSize: 11, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, marginTop: 2, lineHeight: 16 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginRight: 8 },
  badgeText: { fontSize: 9, fontFamily: theme.typography.bold },
});
