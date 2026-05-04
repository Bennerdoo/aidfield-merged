import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';
import { useAppContext } from '../context/AppContext';
import { analyzeSymptomsWithTimeout } from '../services/geminiService';
import { parseGeminiResponse } from '../services/responseFormatter';
import { routeQueryOffline } from '../engine/scenarioRouter';
import { saveHistory } from '../database/db';

const SYMPTOMS = [
  'Chest Pain', 'Difficulty Breathing', 'Severe Bleeding', 'Unconscious',
  'Seizure', 'Burns', 'Fracture', 'Vomiting', 'Choking', 'Allergic Reaction',
  'Headache', 'Snake Bite', 'High Fever', 'Eye Injury',
];

export default function SymptomCheckerScreen() {
  const navigation = useNavigation<any>();
  const { state } = useAppContext();
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const isSwahili = state.settings.language === 'sw';

  const toggle = (s: string) =>
    setSelected(prev => prev.includes(s) ? prev.filter(i => i !== s) : [...prev, s]);

  const handleAnalyze = async () => {
    if (selected.length === 0) return;
    setLoading(true);
    const query = selected.join(', ');
    const isAIReady = state.connectivity.isOnline && state.settings.ai_enabled && !state.settings.offline_only_mode;

    if (isAIReady) {
      try {
        const raw = await analyzeSymptomsWithTimeout(query, isSwahili);
        const parsed = parseGeminiResponse(raw, query);
        if (parsed) {
          await saveHistory({ scenario_id: null, query_text: query, response_type: 'ai', ai_analysis: JSON.stringify(parsed), started_at: new Date().toISOString(), completed_at: new Date().toISOString(), is_bookmarked: false });
          setLoading(false);
          navigation.navigate('Scenario', { aiData: parsed });
          return;
        }
      } catch (e) { console.log('AI failed, falling back', e); }
    }

    // Offline fallback
    const matches = await routeQueryOffline(query);
    setLoading(false);
    if (matches.length > 0) {
      const top = matches[0];
      await saveHistory({ scenario_id: top.scenario.id, query_text: query, response_type: 'offline', ai_analysis: null, started_at: new Date().toISOString(), completed_at: new Date().toISOString(), is_bookmarked: false });
      navigation.navigate('Scenario', { scenarioId: top.scenario.id });
    } else {
      Alert.alert('No Match', 'Could not find a specific scenario. Try Search.');
      navigation.navigate('Search', { screen: 'SearchMain' });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Symptom Checker</Text>
          <Text style={styles.subtitle}>Select symptoms · {state.connectivity.isOnline ? 'AI ready' : 'Offline mode'}</Text>
        </View>
        <View style={[styles.aiDot, { backgroundColor: state.connectivity.isOnline ? theme.colors.aiPurple : theme.colors.border }]} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.sectionLabel}>SELECT ALL THAT APPLY</Text>
        <View style={styles.chipGrid}>
          {SYMPTOMS.map(s => {
            const sel = selected.includes(s);
            return (
              <TouchableOpacity key={s} style={[styles.chip, sel && styles.chipSel]} onPress={() => toggle(s)}>
                {sel && <Ionicons name="checkmark-circle" size={14} color="#FFF" style={{ marginRight: 4 }} />}
                <Text style={[styles.chipText, sel && styles.chipTextSel]}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {selected.length > 0 && (
          <View style={styles.selectedBox}>
            <Text style={styles.selectedLabel}>Selected: {selected.join(' · ')}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.analyzeBtn, (selected.length === 0 || loading) && styles.analyzeBtnDisabled]}
          onPress={handleAnalyze}
          disabled={selected.length === 0 || loading}
        >
          {loading
            ? <ActivityIndicator color="#FFF" />
            : <>
                <Ionicons name={state.connectivity.isOnline ? 'pulse' : 'search'} size={20} color="#FFF" />
                <Text style={styles.analyzeText}>
                  {state.connectivity.isOnline ? ' Analyze with AI' : ' Find Guide (Offline)'}
                </Text>
              </>
          }
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { paddingTop: 54, paddingHorizontal: 16, paddingBottom: 14, backgroundColor: theme.colors.surface, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  backBtn: { marginRight: 12 },
  title: { fontSize: 18, fontFamily: theme.typography.bold, color: theme.colors.text },
  subtitle: { fontSize: 10, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, marginTop: 1 },
  aiDot: { width: 10, height: 10, borderRadius: 5, marginLeft: 'auto' },
  scroll: { padding: 16, paddingBottom: 100 },
  sectionLabel: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary, marginBottom: 12, letterSpacing: 0.5 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chip: { backgroundColor: '#FFF', borderWidth: 1.5, borderColor: theme.colors.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center' },
  chipSel: { backgroundColor: theme.colors.aiPurple, borderColor: theme.colors.aiPurple },
  chipText: { fontSize: 13, fontFamily: theme.typography.semiBold, color: theme.colors.text },
  chipTextSel: { color: '#FFF' },
  selectedBox: { backgroundColor: '#EDE7F6', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#D1C4E9' },
  selectedLabel: { fontSize: 12, fontFamily: theme.typography.regular, color: theme.colors.aiPurple, lineHeight: 18 },
  footer: { padding: 16, backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.border },
  analyzeBtn: { backgroundColor: theme.colors.aiPurple, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 15, borderRadius: 999 },
  analyzeBtnDisabled: { backgroundColor: '#BDBDBD' },
  analyzeText: { color: '#FFF', fontSize: 15, fontFamily: theme.typography.bold },
});
