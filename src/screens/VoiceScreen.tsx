import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { theme } from '../theme';
import { searchScenarios } from '../database/db';

type Status = 'idle' | 'listening' | 'processing' | 'done';

function urgencyColor(level: string) {
  if (level === 'critical') return theme.colors.urgencyRed;
  if (level === 'high') return theme.colors.urgencyAmber;
  return theme.colors.urgencyGreen;
}

export default function VoiceScreen() {
  const navigation = useNavigation<any>();
  const [transcript, setTranscript] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [listening, setListening] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => () => { Speech.stop(); stopPulse(); }, []);

  const startPulse = () => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 650, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 650, useNativeDriver: true }),
      ])
    );
    loopRef.current = loop;
    loop.start();
  };

  const stopPulse = () => {
    loopRef.current?.stop();
    pulseAnim.setValue(1);
  };

  const startListening = () => {
    setListening(true);
    setStatus('listening');
    setTranscript('');
    setResults([]);
    startPulse();

    setTimeout(async () => {
      stopPulse();
      setListening(false);
      setStatus('processing');
      // Simulated transcript — replace with real expo-speech-recognition for production
      const sim = 'someone is not breathing and has no pulse';
      setTranscript(sim);
      setLoading(true);
      try {
        const data = await searchScenarios(sim);
        setResults(data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); setStatus('done'); }
    }, 3000);
  };

  const reset = () => {
    Speech.stop();
    setListening(false);
    setTranscript('');
    setResults([]);
    setStatus('idle');
    stopPulse();
  };

  const statusText = {
    idle: 'Tap the mic and describe the emergency',
    listening: 'Listening… speak clearly',
    processing: 'Finding matching guidance…',
    done: 'Here is what I found',
  }[status];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Voice Input</Text>
        <Text style={styles.headerSub}>Describe the emergency out loud</Text>
      </View>

      {/* Emergency banner */}
      <TouchableOpacity style={styles.emerBanner} onPress={() => navigation.navigate('Settings', { screen: 'Emergency' })}>
        <Ionicons name="call" size={16} color="#FFF" />
        <Text style={styles.emerText}>  Emergency Call — 999 / 112</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Mic button */}
        <View style={styles.micSection}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity
              style={[styles.micBtn, listening && styles.micBtnActive]}
              onPress={listening ? reset : startListening}
              disabled={status === 'processing'}
              activeOpacity={0.85}
            >
              <Ionicons name={listening ? 'stop' : 'mic'} size={52} color="#FFF" />
            </TouchableOpacity>
          </Animated.View>
          <Text style={styles.statusText}>{statusText}</Text>
          {status !== 'idle' && (
            <TouchableOpacity style={styles.resetBtn} onPress={reset}>
              <Ionicons name="refresh" size={16} color={theme.colors.primary} />
              <Text style={styles.resetText}> Start over</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Transcript */}
        {transcript.length > 0 && (
          <View style={styles.transcriptBox}>
            <Text style={styles.transcriptLabel}><Ionicons name="mic-outline" size={13} /> You said:</Text>
            <Text style={styles.transcriptText}>"{transcript}"</Text>
          </View>
        )}

        {loading && <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 24 }} />}

        {/* Results */}
        {results.length > 0 && (
          <>
            <Text style={styles.resultsLabel}>Matching scenarios:</Text>
            {results.map(item => {
              const uc = urgencyColor(item.urgency_level);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.card}
                  onPress={() => navigation.navigate('Home', { screen: 'Scenario', params: { scenarioId: item.id } })}
                  activeOpacity={0.75}
                >
                  <View style={[styles.urgBar, { backgroundColor: uc }]} />
                  <View style={styles.cardContent}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                    <View style={[styles.badge, { backgroundColor: uc + '22' }]}>
                      <Text style={[styles.badgeText, { color: uc }]}>{item.urgency_level?.toUpperCase()}</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.border} />
                </TouchableOpacity>
              );
            })}
          </>
        )}

        {status === 'done' && results.length === 0 && (
          <View style={styles.noResults}>
            <Ionicons name="alert-circle-outline" size={40} color={theme.colors.border} />
            <Text style={styles.noResultsText}>No matching scenario found. Try the Search tab or call 999.</Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.dark, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 },
  headerTitle: { fontSize: 20, fontFamily: theme.typography.bold, color: '#FFF' },
  headerSub: { fontSize: 11, fontFamily: theme.typography.regular, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  emerBanner: { backgroundColor: theme.colors.urgencyRed, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 9 },
  emerText: { color: '#FFF', fontFamily: theme.typography.bold, fontSize: 13 },
  scroll: { padding: 16, alignItems: 'center' },
  micSection: { alignItems: 'center', paddingVertical: 36, gap: 16 },
  micBtn: { width: 120, height: 120, borderRadius: 60, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: theme.colors.primary, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  micBtnActive: { backgroundColor: theme.colors.urgencyRed },
  statusText: { fontSize: 15, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, textAlign: 'center', paddingHorizontal: 32, lineHeight: 22 },
  resetBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: theme.colors.primary },
  resetText: { fontSize: 13, fontFamily: theme.typography.semiBold, color: theme.colors.primary },
  transcriptBox: { width: '100%', backgroundColor: theme.colors.surface, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: theme.colors.border, marginBottom: 16 },
  transcriptLabel: { fontSize: 12, fontFamily: theme.typography.semiBold, color: theme.colors.textSecondary, marginBottom: 6 },
  transcriptText: { fontSize: 15, fontFamily: theme.typography.regular, color: theme.colors.text, fontStyle: 'italic', lineHeight: 22 },
  resultsLabel: { alignSelf: 'flex-start', fontSize: 13, fontFamily: theme.typography.bold, color: theme.colors.text, marginBottom: 10 },
  card: { width: '100%', backgroundColor: theme.colors.surface, borderRadius: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', elevation: 1 },
  urgBar: { width: 4, alignSelf: 'stretch' },
  cardContent: { flex: 1, padding: 14, gap: 3 },
  cardTitle: { fontSize: 14, fontFamily: theme.typography.bold, color: theme.colors.text },
  cardDesc: { fontSize: 12, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, lineHeight: 17 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 9, fontFamily: theme.typography.bold },
  noResults: { alignItems: 'center', gap: 12, paddingTop: 24, paddingHorizontal: 32 },
  noResultsText: { fontSize: 14, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, textAlign: 'center', lineHeight: 21 },
});
