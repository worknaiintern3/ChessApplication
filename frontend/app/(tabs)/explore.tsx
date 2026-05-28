import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

const TIPS = [
  { icon: '♟', title: 'Control the Center', desc: 'Place pawns on e4/d4 to control the center of the board early.' },
  { icon: '♞', title: 'Develop Your Pieces', desc: 'Move knights and bishops out before castling. Dont move the same piece twice.' },
  { icon: '♚', title: 'Castle Early', desc: 'Castling protects your king and connects your rooks.' },
  { icon: '♛', title: 'Dont Bring Queen Early', desc: 'Early queen development can be punished by opponent tempo attacks.' },
  { icon: '♜', title: 'Connect Your Rooks', desc: 'After castling, connect rooks on the back rank for maximum power.' },
  { icon: '⚔️', title: 'Think Before You Move', desc: 'Always ask: Is my piece safe? Does this move create a weakness?' },
];

export default function ExploreScreen() {
  const router = useRouter();
  const { appColors } = useBoardTheme();

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.logoIcon}>♛</Text>
          <Text style={styles.logoText}>OMENXIS</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>CHESS TIPS</Text>

        {TIPS.map((tip, i) => (
          <View key={i} style={styles.tipCard}>
            <Text style={styles.tipIcon}>{tip.icon}</Text>
            <View style={styles.tipInfo}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipDesc}>{tip.desc}</Text>
            </View>
          </View>
        ))}

        <Text style={styles.sectionLabel}>QUICK ACTIONS</Text>

        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/(tabs)/level-select')}>
          <Text style={styles.actionIcon}>🤖</Text>
          <Text style={styles.actionText}>Play vs Computer</Text>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/(tabs)/leaderboard')}>
          <Text style={styles.actionIcon}>🏆</Text>
          <Text style={styles.actionText}>View Leaderboard</Text>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/(tabs)/premium')}>
          <Text style={styles.actionIcon}>👑</Text>
          <Text style={styles.actionText}>Elite Memberships</Text>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => Linking.openURL('https://www.chess.com/learn-how-to-play-chess')}>
          <Text style={styles.actionIcon}>📖</Text>
          <Text style={styles.actionText}>Learn Chess Rules</Text>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoIcon: { fontSize: 20, color: colors.accent },
  logoText: { fontSize: 18, fontWeight: '900', color: colors.text, letterSpacing: 3 },
  content: { padding: 20, paddingBottom: 40 },
  sectionLabel: { fontSize: 11, color: colors.accent, fontWeight: '800', letterSpacing: 2, marginBottom: 12, marginTop: 8 },
  tipCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 14,
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    marginBottom: 10, borderWidth: 1, borderColor: colors.border,
  },
  tipIcon: { fontSize: 24, marginTop: 2, color: colors.text },
  tipInfo: { flex: 1 },
  tipTitle: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 4 },
  tipDesc: { fontSize: 12, color: colors.subtext, lineHeight: 18 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    marginBottom: 10, borderWidth: 1, borderColor: colors.border,
  },
  actionIcon: { fontSize: 22 },
  actionText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  actionArrow: { fontSize: 22, color: colors.accent },
});
