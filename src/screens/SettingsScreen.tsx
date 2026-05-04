import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Switch, ScrollView, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';
import { useAppContext } from '../context/AppContext';
import { getSettings } from '../database/db';

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const { state, dispatch } = useAppContext();
  const { settings } = state;
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      if (s && Object.keys(s).length > 0) {
        dispatch({
          type: 'UPDATE_SETTINGS',
          payload: {
            language: (s.language as any) || 'en',
            ai_enabled: s.ai_enabled === '1',
            offline_only_mode: s.offline_only_mode === '1',
            tts_speed: parseFloat(s.tts_speed) || 0.85,
          },
        });
      }
      setLoaded(true);
    })();
  }, []);

  if (!loaded) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.sectionTitle}>PREFERENCES</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="language" size={22} color={theme.colors.primary} />
              <Text style={styles.rowText}>Language / Lugha</Text>
            </View>
            <TouchableOpacity
              style={styles.langBtn}
              onPress={() => dispatch({ type: 'UPDATE_SETTINGS', payload: { language: settings.language === 'en' ? 'sw' : 'en' } })}
            >
              <Text style={styles.langBtnText}>{settings.language === 'en' ? 'English' : 'Swahili'}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="volume-high" size={22} color={theme.colors.primary} />
              <Text style={styles.rowText}>TTS Speed</Text>
            </View>
            <Text style={styles.rowVal}>{settings.tts_speed}x</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>CONNECTIVITY & AI</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="pulse" size={22} color={theme.colors.aiPurple} />
              <Text style={styles.rowText}>Use AI when online</Text>
            </View>
            <Switch
              value={settings.ai_enabled}
              onValueChange={v => dispatch({ type: 'UPDATE_SETTINGS', payload: { ai_enabled: v } })}
              trackColor={{ true: theme.colors.aiPurple }}
              thumbColor={settings.ai_enabled ? '#FFF' : '#f4f3f4'}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="cloud-offline" size={22} color={theme.colors.textSecondary} />
              <Text style={styles.rowText}>Force Offline Mode</Text>
            </View>
            <Switch
              value={settings.offline_only_mode}
              onValueChange={v => dispatch({ type: 'UPDATE_SETTINGS', payload: { offline_only_mode: v } })}
              trackColor={{ true: theme.colors.warning }}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>EMERGENCY</Text>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Emergency')}>
          <View style={[styles.row, { paddingVertical: 4 }]}>
            <View style={styles.rowLeft}>
              <Ionicons name="call" size={22} color={theme.colors.urgencyRed} />
              <Text style={[styles.rowText, { color: theme.colors.urgencyRed }]}>Emergency Contacts</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
          </View>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>ABOUT</Text>
        <View style={styles.card}>
          <Text style={styles.aboutText}>AidField is an offline-first emergency first aid assistant designed for use in low-connectivity environments.</Text>
          <Text style={styles.aboutVersion}>Version 1.0.0 · Merged Edition</Text>
          <Text style={styles.disclaimer}>⚠️ DISCLAIMER: This app provides general first aid guidance only and is not a substitute for professional medical advice. Always call emergency services in critical situations.</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { paddingTop: 54, paddingHorizontal: 16, paddingBottom: 16, backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  title: { fontSize: 22, fontFamily: theme.typography.bold, color: theme.colors.text },
  scroll: { padding: 16 },
  sectionTitle: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary, marginBottom: 8, marginTop: 6, letterSpacing: 0.5 },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { fontSize: 14, fontFamily: theme.typography.semiBold, color: theme.colors.text },
  rowVal: { fontSize: 14, fontFamily: theme.typography.bold, color: theme.colors.textSecondary },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 4 },
  langBtn: { backgroundColor: '#F5F5F5', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  langBtnText: { fontSize: 12, fontFamily: theme.typography.bold, color: theme.colors.primary },
  aboutText: { fontSize: 13, fontFamily: theme.typography.regular, color: theme.colors.text, lineHeight: 20, marginBottom: 6 },
  aboutVersion: { fontSize: 11, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, marginBottom: 12 },
  disclaimer: { fontSize: 11, fontFamily: theme.typography.regular, color: theme.colors.warning, fontStyle: 'italic', lineHeight: 17 },
});
