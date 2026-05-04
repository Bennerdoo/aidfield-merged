import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Linking, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';

const CONTACTS = [
  { id: 1, name: 'Police & Ambulance',       number: '999',        desc: 'Kenya national emergency number',             icon: 'shield',   color: theme.colors.urgencyRed  },
  { id: 2, name: 'Emergency Services',        number: '112',        desc: 'Works even without airtime or SIM card',     icon: 'call',     color: theme.colors.urgencyRed  },
  { id: 3, name: 'Kenya Red Cross',           number: '0800723999', desc: 'Free 24/7 emergency helpline',               icon: 'medkit',   color: '#C0392B'                 },
  { id: 4, name: 'Nairobi Hospital',          number: '0730017000', desc: 'Nairobi — 24hr emergency',                  icon: 'business', color: theme.colors.urgencyAmber },
  { id: 5, name: 'Kenyatta National Hospital',number: '0722204488', desc: 'Nairobi — public referral hospital',        icon: 'business', color: theme.colors.urgencyAmber },
  { id: 6, name: 'Aga Khan Hospital',         number: '0366200000', desc: 'Nairobi — 24hr emergency',                  icon: 'business', color: theme.colors.urgencyAmber },
  { id: 7, name: 'St John Ambulance',         number: '0721225285', desc: 'Ambulance & first aid services',            icon: 'car',      color: theme.colors.urgencyGreen },
  { id: 8, name: 'Poison Control',            number: '0800721210', desc: 'KNH poison helpline — free',               icon: 'skull',    color: theme.colors.urgencyAmber },
];

export default function EmergencyScreen() {
  const navigation = useNavigation<any>();

  const handleCall = (contact: typeof CONTACTS[0]) => {
    Alert.alert(
      `Call ${contact.name}?`,
      `You are about to call ${contact.number}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Call ${contact.number}`, style: 'destructive', onPress: () => Linking.openURL(`tel:${contact.number}`) },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Emergency Contacts</Text>
          <Text style={styles.headerSub}>Tap any contact to call immediately</Text>
        </View>
      </View>

      {/* Priority 2 buttons */}
      <View style={styles.priorityRow}>
        {CONTACTS.slice(0, 2).map(c => (
          <TouchableOpacity key={c.id} style={styles.priorityBtn} onPress={() => handleCall(c)} activeOpacity={0.8}>
            <Ionicons name={c.icon as any} size={28} color="#FFF" />
            <Text style={styles.priorityNum}>{c.number}</Text>
            <Text style={styles.priorityName}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Tip */}
        <View style={styles.tip}>
          <Ionicons name="information-circle" size={16} color={theme.colors.urgencyAmber} />
          <Text style={styles.tipText}> 112 works even without airtime or a SIM card on any network.</Text>
        </View>

        <Text style={styles.sectionLabel}>ALL EMERGENCY CONTACTS</Text>
        {CONTACTS.map(c => (
          <TouchableOpacity key={c.id} style={styles.card} onPress={() => handleCall(c)} activeOpacity={0.75}>
            <View style={[styles.iconBox, { backgroundColor: c.color + '22' }]}>
              <Ionicons name={c.icon as any} size={20} color={c.color} />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardName}>{c.name}</Text>
              <Text style={styles.cardDesc}>{c.desc}</Text>
            </View>
            <View style={styles.callBadge}>
              <Text style={styles.callNum}>{c.number}</Text>
              <Ionicons name="call" size={14} color="#FFF" />
            </View>
          </TouchableOpacity>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.urgencyRed, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  backBtn: { marginRight: 12, padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: theme.typography.bold, color: '#FFF' },
  headerSub: { fontSize: 11, fontFamily: theme.typography.regular, color: 'rgba(255,255,255,0.8)', marginTop: 1 },
  priorityRow: { backgroundColor: theme.colors.urgencyRed, flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 20, gap: 10 },
  priorityBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, padding: 16, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  priorityNum: { fontSize: 28, fontFamily: theme.typography.bold, color: '#FFF', letterSpacing: 1 },
  priorityName: { fontSize: 10, fontFamily: theme.typography.regular, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  scroll: { padding: 16 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FFF8E1', borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: '#FFE082' },
  tipText: { fontSize: 12, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, flex: 1, lineHeight: 18 },
  sectionLabel: { fontSize: 11, fontFamily: theme.typography.bold, color: theme.colors.textSecondary, marginBottom: 10, letterSpacing: 0.5 },
  card: { backgroundColor: theme.colors.surface, borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', elevation: 1 },
  iconBox: { width: 42, height: 42, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardText: { flex: 1 },
  cardName: { fontSize: 13, fontFamily: theme.typography.bold, color: theme.colors.text },
  cardDesc: { fontSize: 11, fontFamily: theme.typography.regular, color: theme.colors.textSecondary, marginTop: 2 },
  callBadge: { backgroundColor: theme.colors.urgencyRed, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, alignItems: 'center', gap: 3, minWidth: 68 },
  callNum: { fontSize: 12, fontFamily: theme.typography.bold, color: '#FFF' },
});
