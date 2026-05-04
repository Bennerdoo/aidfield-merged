import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { getCategories, getCriticalScenarios } from '../database/db';
import { Category, Scenario } from '../types';

type NavProp = StackNavigationProp<any, 'HomeMain'>;

function getIconName(icon: string): keyof typeof import('@expo/vector-icons/build/Icons/Ionicons').default['glyphMap'] {
  const map: Record<string, string> = {
    heart: 'heart', 'water-outline': 'water-outline', flame: 'flame', 'alert-circle': 'alert-circle',
    bandage: 'bandage', skull: 'skull', bug: 'bug', flash: 'flash', warning: 'warning',
    thermometer: 'thermometer', medical: 'medical',
  };
  return (map[icon] || 'medkit') as any;
}

export default function HomeScreen() {
  const navigation = useNavigation<NavProp>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [criticals, setCriticals] = useState<Scenario[]>([]);

  useEffect(() => {
    (async () => {
      const [cats, crits] = await Promise.all([getCategories(), getCriticalScenarios()]);
      setCategories(cats);
      setCriticals(crits);
    })();
  }, []);

  const handleEmergencyDial = () => {
    Alert.alert(
      'Emergency Services',
      'Call 999 or 112 immediately?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call 999', onPress: () => Linking.openURL('tel:999') },
        { text: 'Call 112', onPress: () => Linking.openURL('tel:112') },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>AidField</Text>
          <Text style={styles.headerSub}>Emergency first aid — offline ready</Text>
        </View>
        <View style={styles.onlineDot} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Emergency Card */}
        <TouchableOpacity style={styles.emergencyCard} onPress={handleEmergencyDial} activeOpacity={0.85}>
          <View style={styles.emergencyRow}>
            <Text style={styles.emergencyTitle}>Life-Threatening Emergency?</Text>
            <Ionicons name="alert-circle" size={24} color="#FFF" />
          </View>
          <Text style={styles.emergencySubText}>Unconscious · Not breathing · Severe bleeding</Text>
          <View style={styles.dialButton}>
            <Ionicons name="call" size={16} color={theme.colors.primary} />
            <Text style={styles.dialButtonText}>Call 999 / 112</Text>
          </View>
        </TouchableOpacity>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
        <View style={styles.quickGrid}>
          <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('SymptomChecker')}>
            <View style={[styles.iconBox, { backgroundColor: theme.colors.aiPurple }]}>
              <Ionicons name="pulse" size={24} color="#FFF" />
            </View>
            <Text style={styles.actionTitle}>Symptom Checker</Text>
            <Text style={styles.actionSub}>AI-powered analysis</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('Voice', { screen: 'Voice' })}>
            <View style={[styles.iconBox, { backgroundColor: theme.colors.urgencyGreen }]}>
              <Ionicons name="mic" size={24} color="#FFF" />
            </View>
            <Text style={styles.actionTitle}>Voice Search</Text>
            <Text style={styles.actionSub}>Describe aloud</Text>
          </TouchableOpacity>
        </View>

        {/* Critical Emergencies */}
        {criticals.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>CRITICAL EMERGENCIES</Text>
            <View style={styles.listCard}>
              {criticals.map((sc, i) => (
                <TouchableOpacity
                  key={sc.id}
                  style={[styles.scenarioRow, i < criticals.length - 1 && styles.rowBorder]}
                  onPress={() => navigation.navigate('Scenario', { scenarioId: sc.id })}
                >
                  <View style={styles.critIconBox}>
                    <Ionicons name="warning" size={18} color="#FFF" />
                  </View>
                  <View style={styles.scenarioInfo}>
                    <Text style={styles.scenarioTitle}>{sc.title}</Text>
                    <Text style={styles.scenarioDesc} numberOfLines={1}>{sc.description}</Text>
                  </View>
                  <View style={styles.critBadge}><Text style={styles.critBadgeText}>CRITICAL</Text></View>
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.border} />
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Browse Categories */}
        <Text style={styles.sectionTitle}>BROWSE ALL CATEGORIES</Text>
        <View style={styles.categoryGrid}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryTile, { backgroundColor: cat.color }]}
              onPress={() => navigation.navigate('Category', { categoryId: cat.id, categoryName: cat.name })}
            >
              <Ionicons name={getIconName(cat.icon)} size={30} color="#FFF" />
              <Text style={styles.categoryName}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.dark, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 22, fontFamily: theme.typography.bold, color: '#FFF', letterSpacing: 0.5 },
  headerSub: { fontSize: 11, fontFamily: theme.typography.regular, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  onlineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.success },
  scroll: { padding: 16 },
  emergencyCard: { backgroundColor: theme.colors.primary, borderRadius: 16, padding: 20, marginBottom: 20 },
  emergencyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  emergencyTitle: { color: '#FFF', fontSize: 18, fontFamily: theme.typography.bold, flex: 1 },
  emergencySubText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontFamily: theme.typography.regular, marginBottom: 16 },
  dialButton: { backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, alignSelf: 'flex-start' },
  dialButtonText: { color: theme.colors.primary, fontFamily: theme.typography.bold, marginLeft: 8, fontSize: 14 },
  sectionTitle: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary, marginBottom: 10, marginTop: 4, letterSpacing: 0.5 },
  quickGrid: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  actionCard: { flex: 1, backgroundColor: theme.colors.surface, padding: 16, borderRadius: 14, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  iconBox: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  actionTitle: { fontSize: 13, fontFamily: theme.typography.bold, color: theme.colors.text, textAlign: 'center' },
  actionSub: { fontSize: 10, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 2 },
  listCard: { backgroundColor: theme.colors.surface, borderRadius: 14, overflow: 'hidden', marginBottom: 20, elevation: 1 },
  scenarioRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  critIconBox: { width: 34, height: 34, borderRadius: 8, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  scenarioInfo: { flex: 1 },
  scenarioTitle: { fontSize: 13, fontFamily: theme.typography.bold, color: theme.colors.text },
  scenarioDesc: { fontSize: 11, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, marginTop: 1 },
  critBadge: { backgroundColor: '#FFEBEE', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 8 },
  critBadgeText: { fontSize: 8, fontFamily: theme.typography.bold, color: theme.colors.primary },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  categoryTile: { width: '31%', aspectRatio: 1, borderRadius: 12, justifyContent: 'center', alignItems: 'center', padding: 8 },
  categoryName: { color: '#FFF', fontSize: 9, fontFamily: theme.typography.bold, marginTop: 8, textAlign: 'center' },
});
