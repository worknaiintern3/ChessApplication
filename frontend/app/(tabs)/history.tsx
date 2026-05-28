import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { gameAPI } from '../../services/api';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

interface GameRecord {
  _id: string;
  result: 'win' | 'loss' | 'draw';
  moves: number;
  duration: number;
  playedAt: string;
  gameType: string;
  level: number;
  opponent: string;
  eloChange: number;
  pgn: string;
}

export default function HistoryScreen() {
  const [games, setGames] = useState<GameRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const { appColors } = useBoardTheme();
  const router = useRouter();

  useEffect(() => {
    gameAPI.getHistory().then(res => setGames(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const resultColor = { win: '#22c55e', loss: '#ef4444', draw: '#f59e0b' };
  const resultIcon = { win: '🏆', loss: '😔', draw: '🤝' };

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>‹ Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>📋 Game History</Text>
      {loading ? (
        <ActivityIndicator color={appColors.accent} size="large" style={{ marginTop: 40 }} />
      ) : games.length === 0 ? (
        <Text style={styles.empty}>No games played yet. Start playing!</Text>
      ) : (
        <FlatList
          data={games}
          keyExtractor={item => item._id}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardLeft}>
                <Text style={styles.resultIcon}>{resultIcon[item.result]}</Text>
                <View>
                  <Text style={[styles.result, { color: resultColor[item.result] }]}>
                    {item.result.toUpperCase()}
                  </Text>
                  <Text style={styles.meta}>
                    {item.gameType === 'multiplayer' ? `👥 vs ${item.opponent}` : `🤖 Level ${item.level}`}
                    {' · '}{item.moves} moves
                  </Text>
                  <Text style={[styles.elo, { color: item.eloChange >= 0 ? '#22c55e' : '#ef4444' }]}>
                    {item.eloChange >= 0 ? '+' : ''}{item.eloChange} ELO
                  </Text>
                </View>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.date}>{new Date(item.playedAt).toLocaleDateString()}</Text>
                {item.pgn ? (
                  <TouchableOpacity
                    style={styles.replayBtn}
                    onPress={() => router.push({ pathname: '/(tabs)/pgn-viewer', params: { pgn: item.pgn, gameId: item._id } })}
                  >
                    <Text style={styles.replayText}>▶ Replay</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 24, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 24 },
  back: { color: colors.accent, fontSize: 18, fontWeight: '600', marginBottom: 20 },
  empty: { color: colors.subtext, textAlign: 'center', marginTop: 40, fontSize: 16 },
  card: {
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cardRight: { alignItems: 'flex-end', gap: 6 },
  resultIcon: { fontSize: 28 },
  result: { fontSize: 16, fontWeight: '700' },
  meta: { color: colors.subtext, fontSize: 12, marginTop: 2 },
  elo: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  date: { color: colors.subtext, fontSize: 12 },
  replayBtn: { backgroundColor: colors.accent + '22', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: colors.accent + '44' },
  replayText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
});
