import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity,
  ActivityIndicator, Keyboard, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import { theme } from '../theme';
import { searchScenarios } from '../database/db';
import { routeQueryOffline } from '../engine/scenarioRouter';
import { useAppContext } from '../context/AppContext';
import { analyzeSymptomsWithTimeout } from '../services/geminiService';
import { parseGeminiResponse } from '../services/responseFormatter';
import { saveHistory } from '../database/db';

const QUICK_CHIPS = ['CPR', 'Bleeding', 'Burn', 'Choking', 'Snake bite', 'Seizure', 'Fracture'];

function urgencyColor(level: string) {
  if (level === 'critical') return theme.colors.urgencyRed;
  if (level === 'high') return theme.colors.urgencyAmber;
  return theme.colors.urgencyGreen;
}

export default function SearchScreen() {
  const navigation = useNavigation<any>();
  const { state } = useAppContext();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [aiResult, setAiResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [mode, setMode] = useState<'offline' | 'ai'>('offline');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [speaking, setSpeaking] = useState(false);
  const stopRef = useRef(false);

  const handleSearch = useCallback(async (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) { setResults([]); setSearched(false); return; }
    setLoading(true); setSearched(true);
    try {
      const data = await searchScenarios(text.trim());
      setResults(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  const handleAISearch = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    setLoading(true); setAiResult(null); setMode('ai');
    Speech.stop(); setSpeaking(false);
    try {
      const raw = await analyzeSymptomsWithTimeout(query.trim(), state.settings.language === 'sw');
      const parsed = parseGeminiResponse(raw, query.trim());
      if (parsed) {
        await saveHistory({ scenario_id: null, query_text: query, response_type: 'ai', ai_analysis: JSON.stringify(parsed), started_at: new Date().toISOString(), completed_at: new Date().toISOString(), is_bookmarked: false });
        setAiResult(parsed);
      } else { setAiResult({ error: 'Could not parse AI response.' }); }
    } catch {
      setAiResult({ error: 'AI unavailable. Using offline results.' });
    } finally { setLoading(false); }
  };

  const clearAll = () => {
    Speech.stop(); setSpeaking(false); setQuery(''); setResults([]);
    setAiResult(null); setSearched(false); setMode('offline'); setSelectedImage(null);
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7, base64: true });
    if (!res.canceled) setSelectedImage(res.assets[0]);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchCameraAsync({ quality: 0.7, base64: true });
    if (!res.canceled) setSelectedImage(res.assets[0]);
  };

  const speakResult = async (parsed: any) => {
    if (speaking) { stopRef.current = true; Speech.stop(); setSpeaking(false); return; }
    stopRef.current = false; setSpeaking(true);
    const lines: string[] = [];
    parsed.steps?.forEach((st: any, i: number) => lines.push(`Step ${i + 1}. ${st.instruction}`));
    for (const line of lines) {
      if (stopRef.current) break;
      await new Promise<void>(res => Speech.speak(line, { rate: 0.85, onDone: () => res(), onError: () => res() }));
    }
    setSpeaking(false);
  };

  const isOnline = state.connectivity.isOnline && state.settings.ai_enabled && !state.settings.offline_only_mode;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Search Guides</Text>
        <Text style={styles.subtitle}>Describe symptoms or browse all scenarios</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
          <TextInput
            style={styles.input} placeholder="e.g. 'chest pain', 'snake bite'"
            value={query} onChangeText={handleSearch}
            returnKeyType="search" autoCorrect={false}
          />
          {query.length > 0 && <TouchableOpacity onPress={clearAll}><Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} /></TouchableOpacity>}
        </View>

        {/* Camera / gallery row */}
        <View style={styles.mediaRow}>
          <TouchableOpacity style={styles.mediaBtn} onPress={takePhoto}>
            <Ionicons name="camera" size={16} color={theme.colors.primary} />
            <Text style={styles.mediaBtnText}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.mediaBtn} onPress={pickImage}>
            <Ionicons name="image" size={16} color={theme.colors.primary} />
            <Text style={styles.mediaBtnText}>Gallery</Text>
          </TouchableOpacity>
          {selectedImage && (
            <View style={{ position: 'relative' }}>
              <Image source={{ uri: selectedImage.uri }} style={styles.imgPreview} />
              <TouchableOpacity style={styles.imgRemove} onPress={() => setSelectedImage(null)}>
                <Ionicons name="close-circle" size={18} color={theme.colors.urgencyRed} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* AI button */}
        {query.trim().length > 2 && (
          <TouchableOpacity
            style={[styles.aiBtn, !isOnline && styles.aiBtnOff]}
            onPress={handleAISearch}
            disabled={!isOnline || loading}
          >
            <Ionicons name="sparkles" size={16} color={isOnline ? '#FFF' : theme.colors.textSecondary} />
            <Text style={[styles.aiBtnText, !isOnline && { color: theme.colors.textSecondary }]}>
              {isOnline ? '  Ask AI' : '  Offline — AI unavailable'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Quick chips */}
      {!searched && (
        <View style={styles.chipsWrap}>
          <Text style={styles.chipsLabel}>QUICK SEARCH</Text>
          <View style={styles.chipsRow}>
            {QUICK_CHIPS.map(c => (
              <TouchableOpacity key={c} style={styles.chip} onPress={() => handleSearch(c)}>
                <Text style={styles.chipText}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {loading
        ? <View style={styles.loadingBox}><ActivityIndicator size="large" color={theme.colors.primary} /><Text style={styles.loadingText}>{mode === 'ai' ? 'Getting AI guidance…' : 'Searching…'}</Text></View>
        : (
          <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* AI result */}
            {mode === 'ai' && aiResult && !aiResult.error && (
              <View style={styles.aiCard}>
                <View style={styles.aiBadgeRow}>
                  <View style={styles.aiBadge}><Ionicons name="sparkles" size={12} color="#FFF" /><Text style={styles.aiBadgeText}> AI Guidance</Text></View>
                  <View style={[styles.urg, { backgroundColor: urgencyColor(aiResult.scenario?.urgency_level) + '22' }]}>
                    <Text style={[styles.urgText, { color: urgencyColor(aiResult.scenario?.urgency_level) }]}>{aiResult.scenario?.urgency_level?.toUpperCase()}</Text>
                  </View>
                  <TouchableOpacity style={[styles.speakBtn, speaking && styles.speakBtnActive]} onPress={() => speakResult(aiResult)}>
                    <Ionicons name={speaking ? 'stop-circle' : 'volume-high'} size={15} color={speaking ? '#FFF' : theme.colors.primary} />
                    <Text style={[styles.speakText, speaking && { color: '#FFF' }]}>{speaking ? ' Stop' : ' Listen'}</Text>
                  </TouchableOpacity>
                </View>
                {aiResult.steps?.map((st: any, i: number) => (
                  <View key={i} style={styles.aiStep}>
                    <View style={styles.aiNum}><Text style={styles.aiNumText}>{i + 1}</Text></View>
                    <Text style={styles.aiStepText}>{st.instruction}</Text>
                  </View>
                ))}
                {aiResult.resources?.length > 0 && (
                  <View style={styles.resBox}>
                    <Text style={styles.resTitle}>Improvised Resources</Text>
                    {aiResult.resources.map((r: any, i: number) => (
                      <Text key={i} style={styles.resLine}>• Instead of <Text style={{ fontFamily: theme.typography.bold }}>{r.item}</Text>: use {r.alternative}</Text>
                    ))}
                  </View>
                )}
              </View>
            )}
            {mode === 'ai' && aiResult?.error && (
              <View style={styles.errBox}><Ionicons name="cloud-offline-outline" size={18} color={theme.colors.urgencyAmber} /><Text style={styles.errText}> {aiResult.error}</Text></View>
            )}

            {/* Offline results */}
            {results.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>{mode === 'ai' ? 'OFFLINE MATCHES' : 'RESULTS'}</Text>
                {results.map(item => {
                  const uc = urgencyColor(item.urgency_level);
                  return (
                    <TouchableOpacity key={item.id} style={styles.card} onPress={() => { Keyboard.dismiss(); navigation.navigate('Scenario', { scenarioId: item.id }); }} activeOpacity={0.75}>
                      <View style={[styles.urgBar, { backgroundColor: uc }]} />
                      <View style={styles.cardContent}>
                        <Text style={styles.cardTitle}>{item.title}</Text>
                        {item.category_name && <Text style={styles.cardCat}><Ionicons name="folder-outline" size={11} /> {item.category_name}</Text>}
                        <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={theme.colors.border} />
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {searched && results.length === 0 && !aiResult && (
              <View style={styles.emptyBox}>
                <Ionicons name="search-outline" size={48} color={theme.colors.border} />
                <Text style={styles.emptyTitle}>No results found</Text>
                <Text style={styles.emptySub}>Try different keywords or tap Ask AI for intelligent guidance.</Text>
              </View>
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        )
      }
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.surface, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: theme.colors.border, gap: 10 },
  title: { fontSize: 22, fontFamily: theme.typography.bold, color: theme.colors.text },
  subtitle: { fontSize: 12, fontFamily: theme.typography.regular, color: theme.colors.textSecondary },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.background, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: theme.colors.border, gap: 8 },
  input: { flex: 1, fontSize: 14, fontFamily: theme.typography.regular, color: theme.colors.text },
  mediaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  mediaBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: theme.colors.primary, backgroundColor: '#FFF0F0' },
  mediaBtnText: { fontSize: 12, fontFamily: theme.typography.semiBold, color: theme.colors.primary },
  imgPreview: { width: 48, height: 48, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.border },
  imgRemove: { position: 'absolute', top: -8, right: -8 },
  aiBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.aiPurple, borderRadius: 999, paddingVertical: 10 },
  aiBtnOff: { backgroundColor: theme.colors.border },
  aiBtnText: { color: '#FFF', fontSize: 14, fontFamily: theme.typography.bold },
  chipsWrap: { padding: 16, paddingBottom: 0 },
  chipsLabel: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary, marginBottom: 8 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: '#FFF', borderWidth: 1, borderColor: theme.colors.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  chipText: { fontSize: 12, fontFamily: theme.typography.semiBold, color: theme.colors.text },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 40 },
  loadingText: { fontSize: 14, fontFamily: theme.typography.regular, color: theme.colors.textSecondary },
  list: { padding: 16 },
  sectionLabel: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary, marginBottom: 10, letterSpacing: 0.5 },
  card: { backgroundColor: theme.colors.surface, borderRadius: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', elevation: 1 },
  urgBar: { width: 4, alignSelf: 'stretch' },
  cardContent: { flex: 1, padding: 14 },
  cardTitle: { fontSize: 14, fontFamily: theme.typography.bold, color: theme.colors.text, marginBottom: 2 },
  cardCat: { fontSize: 10, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, marginBottom: 3 },
  cardDesc: { fontSize: 12, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, lineHeight: 17 },
  aiCard: { backgroundColor: theme.colors.surface, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: theme.colors.aiPurple + '44', elevation: 1 },
  aiBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  aiBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.aiPurple, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  aiBadgeText: { fontSize: 11, fontFamily: theme.typography.bold, color: '#FFF' },
  urg: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  urgText: { fontSize: 10, fontFamily: theme.typography.bold },
  speakBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1.5, borderColor: theme.colors.primary, marginLeft: 'auto' },
  speakBtnActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  speakText: { fontSize: 12, fontFamily: theme.typography.semiBold, color: theme.colors.primary },
  aiStep: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  aiNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.colors.aiPurple, justifyContent: 'center', alignItems: 'center', marginRight: 10, marginTop: 1 },
  aiNumText: { color: '#FFF', fontSize: 12, fontFamily: theme.typography.bold },
  aiStepText: { flex: 1, fontSize: 14, fontFamily: theme.typography.regular, color: theme.colors.text, lineHeight: 21 },
  resBox: { marginTop: 12, backgroundColor: '#E8EAF6', borderRadius: 10, padding: 12 },
  resTitle: { fontSize: 12, fontFamily: theme.typography.bold, color: theme.colors.aiPurple, marginBottom: 8 },
  resLine: { fontSize: 12, fontFamily: theme.typography.regular, color: theme.colors.text, marginBottom: 4, lineHeight: 18 },
  errBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF8E1', borderRadius: 10, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: '#FFE082' },
  errText: { fontSize: 13, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, flex: 1 },
  emptyBox: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 17, fontFamily: theme.typography.bold, color: theme.colors.text },
  emptySub: { fontSize: 13, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
});
