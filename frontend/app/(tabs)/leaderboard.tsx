import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { authAPI } from '../../services/api';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

export default function LeaderboardScreen() {
  const [players, setPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { appColors } = useBoardTheme();
  const router = useRouter();

  useEffect(() => {
    authAPI.getLeaderboard().then(res => setPlayers(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>‹</Text>
        </TouchableOpacity>
        <View style={styles.logoRow}>
          <Text style={styles.logoIcon}>♛</Text>
          <Text style={styles.logoText}>OMENXIS</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.titleRow}>
        <Text style={styles.title}>🏆 Leaderboard</Text>
        <Text style={styles.subtitle}>Top 50 Players</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={appColors.accent} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={players}
          keyExtractor={item => item._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
          renderItem={({ item, index }) => (
            <View style={[styles.card, index < 3 && styles.topCard]}>
              <View style={styles.rankBox}>
                <Text style={styles.rankText}>
                  {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                </Text>
              </View>
              <View style={styles.avatarBox}>
                <Text style={styles.avatarText}>{item.avatar || item.username?.[0]?.toUpperCase() || '?'}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.username}>{item.username}</Text>
                <Text style={styles.stats}>
                  {item.gamesPlayed}G · {item.gamesWon}W
                  {item.winStreak > 0 ? ` · 🔥${item.winStreak}` : ''}
                </Text>
              </View>
              <View style={[styles.eloBadge, index < 3 && styles.topEloBadge]}>
                <Text style={[styles.eloText, index < 3 && styles.topEloText]}>⚡ {item.elo}</Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  back: { fontSize: 28, color: colors.accent, fontWeight: '300' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logoIcon: { fontSize: 18, color: colors.accent },
  logoText: { fontSize: 16, fontWeight: '900', color: colors.text, letterSpacing: 3 },
  titleRow: { paddingHorizontal: 20, paddingVertical: 20 },
  title: { fontSize: 26, fontWeight: '900', color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 12, color: colors.subtext, letterSpacing: 1, textTransform: 'uppercase' },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.card, borderRadius: 14, padding: 14,
    marginBottom: 8, borderWidth: 1, borderColor: colors.border,
  },
  topCard: { borderColor: '#ffd70044', backgroundColor: '#ffd70008' },
  rankBox: { width: 36, alignItems: 'center' },
  rankText: { fontSize: 18, fontWeight: '800', color: colors.subtext },
  avatarBox: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: colors.accent + '11', borderWidth: 1, borderColor: colors.accent + '33',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 18, color: colors.accent, fontWeight: '700' },
  info: { flex: 1 },
  username: { fontSize: 15, fontWeight: '700', color: colors.text },
  stats: { fontSize: 11, color: colors.subtext, marginTop: 2 },
  eloBadge: {
    backgroundColor: colors.border, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  topEloBadge: { backgroundColor: '#ffd70022' },
  eloText: { fontSize: 14, fontWeight: '800', color: colors.subtext },
  topEloText: { color: '#ffd700' },
});
