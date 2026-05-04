import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Linking, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { theme } from '../theme';
import { getFullScenario } from '../database/db';
import { useAppContext } from '../context/AppContext';
import { ScenarioResult } from '../types';

function urgencyToColor(level: string) {
  if (level === 'critical') return theme.colors.urgencyRed;
  if (level === 'high') return theme.colors.urgencyAmber;
  if (level === 'medium') return '#795548';
  return theme.colors.success;
}

export default function ScenarioScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { scenarioId, aiData } = route.params || {};
  const { state } = useAppContext();

  const [data, setData] = useState<ScenarioResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [showSwahili, setShowSwahili] = useState(state.settings.language === 'sw');
  const [showResources, setShowResources] = useState(false);
  const stopRef = useRef(false);

  useEffect(() => {
    (async () => {
      if (aiData) { setData(aiData); }
      else if (scenarioId) { setData(await getFullScenario(scenarioId)); }
      setLoading(false);
    })();
    return () => { Speech.stop(); };
  }, [scenarioId, aiData]);

  const handlePlay = async () => {
    if (!data) return;
    if (isPlaying) {
      stopRef.current = true;
      Speech.stop();
      setIsPlaying(false);
      setActiveStep(0);
      return;
    }
    stopRef.current = false;
    setIsPlaying(true);

    for (let i = 0; i < data.steps.length; i++) {
      if (stopRef.current) break;
      setActiveStep(i + 1);
      const text = showSwahili && data.steps[i].instruction_sw
        ? data.steps[i].instruction_sw
        : data.steps[i].instruction;
      await new Promise<void>((resolve) => {
        Speech.speak(`Step ${i + 1}. ${text}`, {
          rate: state.settings.tts_speed,
          language: showSwahili ? 'sw-KE' : 'en-US',
          onDone: () => resolve(),
          onError: () => resolve(),
          onStopped: () => resolve(),
        });
      });
      await new Promise(r => setTimeout(r, 800));
    }
    setIsPlaying(false);
    setActiveStep(0);
    stopRef.current = false;
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;
  if (!data) return <View style={styles.center}><Text>Scenario not found.</Text></View>;

  const { scenario, steps, resources } = data;
  const headerColor = urgencyToColor(scenario.urgency_level);
  const title = showSwahili ? (scenario.title_sw || scenario.title) : scenario.title;
  const description = showSwahili ? (scenario.description_sw || scenario.description) : scenario.description;
  const progressPct = steps.length > 0 ? (activeStep / steps.length) * 100 : 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Hero Header */}
      <View style={[styles.heroHeader, { backgroundColor: headerColor }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => { Speech.stop(); navigation.goBack(); }}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.heroTop}>
          <View style={styles.urgencyPill}>
            <Text style={styles.urgencyPillText}>{scenario.urgency_level.toUpperCase()}</Text>
          </View>
          <Ionicons name="bookmark-outline" size={22} color="#FFF" />
        </View>
        <Text style={styles.heroTitle}>{title}</Text>
        <Text style={styles.heroSub}>{description}</Text>
        <View style={styles.progressRow}>
          <View style={[styles.progressBar, { width: `${progressPct}%` }]} />
          <Text style={styles.progressText}>{activeStep}/{steps.length}</Text>
        </View>
      </View>

      {/* Action Bar */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.callBtn} onPress={() => Alert.alert('Emergency', 'Call 999 or 112?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Call 999', onPress: () => Linking.openURL('tel:999') }])}>
          <Ionicons name="call" size={15} color="#FFF" />
          <Text style={styles.btnText}>Call 999</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.playBtn, isPlaying && styles.stopBtn]} onPress={handlePlay}>
          <Ionicons name={isPlaying ? 'stop' : 'play'} size={15} color="#FFF" />
          <Text style={styles.btnText}>{isPlaying ? 'Stop' : 'Auto-Play'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.langPill, showSwahili && styles.langPillActive]}
          onPress={() => { Speech.stop(); setIsPlaying(false); setActiveStep(0); setShowSwahili(!showSwahili); }}
        >
          <Ionicons name="language" size={14} color={showSwahili ? '#FFF' : theme.colors.textSecondary} />
          <Text style={[styles.langText, showSwahili && { color: '#FFF' }]}>
            {showSwahili ? 'Swahili' : 'English'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>ACTION STEPS</Text>
        {steps.map((st, i) => {
          const isActive = activeStep === i + 1;
          const instr = showSwahili ? (st.instruction_sw || st.instruction) : st.instruction;
          return (
            <View key={st.id || i} style={[styles.stepCard, isActive && { borderColor: headerColor, borderWidth: 2 }]}>
              <View style={[styles.stepNumBox, isActive && { backgroundColor: headerColor }]}>
                <Text style={[styles.stepNum, isActive && { color: '#FFF' }]}>{st.step_number}</Text>
              </View>
              <View style={styles.stepInfo}>
                <Text style={[styles.stepInstr, isActive && { color: headerColor }]}>{instr}</Text>
                {st.duration_label && (
                  <View style={styles.timerRow}>
                    <Ionicons name="time-outline" size={12} color={theme.colors.textSecondary} />
                    <Text style={styles.timerText}> {st.duration_label}</Text>
                  </View>
                )}
              </View>
              {st.urgency_level && (
                <View style={[styles.stepUrgBadge, { backgroundColor: urgencyToColor(st.urgency_level) + '22' }]}>
                  <Text style={[styles.stepUrgText, { color: urgencyToColor(st.urgency_level) }]}>
                    {st.urgency_level.toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
          );
        })}

        {/* Improvised Resources (from AidField) */}
        {resources && resources.length > 0 && (
          <>
            <TouchableOpacity style={styles.resHeader} onPress={() => setShowResources(!showResources)}>
              <Ionicons name="construct-outline" size={16} color={headerColor} />
              <Text style={[styles.sectionLabel, { marginBottom: 0, marginLeft: 6 }]}>IMPROVISED RESOURCES</Text>
              <Ionicons name={showResources ? 'chevron-up' : 'chevron-down'} size={16} color={theme.colors.textSecondary} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
            {showResources && resources.map((res, i) => (
              <View key={res.id || i} style={[styles.resCard, { borderLeftColor: headerColor }]}>
                <Text style={styles.resItem}><Text style={styles.resLabel}>Standard: </Text>{res.item}</Text>
                <Text style={styles.resItem}><Text style={styles.resLabel}>Substitute: </Text>{res.alternative}</Text>
                {res.notes && <Text style={[styles.resNote, { color: headerColor }]}>💡 {res.notes}</Text>}
              </View>
            ))}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  heroHeader: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  backBtn: { marginBottom: 12 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  urgencyPill: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  urgencyPillText: { color: '#FFF', fontSize: 10, fontFamily: theme.typography.bold },
  heroTitle: { color: '#FFF', fontSize: 22, fontFamily: theme.typography.bold, marginBottom: 4 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontFamily: theme.typography.regular, marginBottom: 14 },
  progressRow: { flexDirection: 'row', alignItems: 'center', height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3 },
  progressBar: { height: 6, backgroundColor: '#FFF', borderRadius: 3 },
  progressText: { color: '#FFF', fontSize: 10, fontFamily: theme.typography.bold, marginLeft: 'auto', paddingLeft: 8 },
  actionBar: { flexDirection: 'row', padding: 14, justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.colors.background, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  callBtn: { backgroundColor: theme.colors.urgencyRed, flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', gap: 5 },
  playBtn: { backgroundColor: theme.colors.aiPurple, flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', gap: 5 },
  stopBtn: { backgroundColor: '#455A64' },
  btnText: { color: '#FFF', fontSize: 12, fontFamily: theme.typography.bold },
  langPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#E0E0E0', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999 },
  langPillActive: { backgroundColor: theme.colors.urgencyGreen },
  langText: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary },
  scroll: { padding: 16, paddingBottom: 40 },
  sectionLabel: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary, marginBottom: 10, letterSpacing: 0.5 },
  stepCard: { backgroundColor: theme.colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, flexDirection: 'row', borderWidth: 1, borderColor: theme.colors.border },
  stepNumBox: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  stepNum: { color: theme.colors.textSecondary, fontSize: 13, fontFamily: theme.typography.bold },
  stepInfo: { flex: 1 },
  stepInstr: { color: theme.colors.text, fontSize: 14, fontFamily: theme.typography.semiBold, lineHeight: 21, marginBottom: 4 },
  timerRow: { flexDirection: 'row', alignItems: 'center' },
  timerText: { color: theme.colors.textSecondary, fontSize: 11, fontFamily: theme.typography.regular },
  stepUrgBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start' },
  stepUrgText: { fontSize: 8, fontFamily: theme.typography.bold },
  resHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 10 },
  resCard: { backgroundColor: theme.colors.surface, borderRadius: 10, padding: 14, marginBottom: 8, borderLeftWidth: 3, borderWidth: 1, borderColor: theme.colors.border },
  resItem: { fontSize: 13, color: theme.colors.textSecondary, lineHeight: 20, marginBottom: 3 },
  resLabel: { fontFamily: theme.typography.bold, color: theme.colors.text },
  resNote: { fontSize: 12, fontFamily: theme.typography.regular, marginTop: 4, fontStyle: 'italic' },
});
