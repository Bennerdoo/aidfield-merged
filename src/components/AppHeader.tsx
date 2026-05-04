import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
}

export default function AppHeader({ title = 'AidField', showBack = false }: AppHeaderProps) {
  const navigation = useNavigation<any>();
  return (
    <View style={styles.header}>
      {showBack && (
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
      )}
      <Text style={styles.title}>{title}</Text>
      <View style={styles.badge}>
        <View style={styles.dot} />
        <Text style={styles.badgeText}>Offline Ready</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.colors.dark,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
  },
  backBtn: { marginRight: 12 },
  title: {
    flex: 1,
    fontSize: 20,
    fontFamily: theme.typography.bold,
    color: '#FFF',
    letterSpacing: 0.5,
  },
  badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: theme.colors.success, marginRight: 5 },
  badgeText: { fontSize: 10, fontFamily: theme.typography.semiBold, color: '#FFF' },
});
