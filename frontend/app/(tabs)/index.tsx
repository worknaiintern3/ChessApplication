import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';
import { gameAPI } from '../../services/api';

interface Stats {
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  elo: number;
  winStreak: number;
  bestStreak: number;
  bestWinLevel: number;
}

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const { appTheme, appColors, setAppTheme } = useBoardTheme();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    gameAPI.getStats().then(res => setStats(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const winRate = stats && stats.gamesPlayed > 0
    ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.logoRow}>
          <Text style={styles.logoIcon}>♛</Text>
          <Text style={styles.logoText}>OMENXIS</Text>
        </View>
        <View style={styles.topActions}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setAppTheme(appTheme === 'dark' ? 'light' : 'dark')}>
            <Text style={styles.iconBtnText}>{appTheme === 'dark' ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/(tabs)/profile')}>
            <Text style={styles.iconBtnText}>👤</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/(tabs)/settings')}>
            <Text style={styles.iconBtnText}>⚙️</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutBtn} onPress={async () => {
            await logout();
            router.replace('/(auth)/login');
          }}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>{user?.username?.[0]?.toUpperCase() ?? 'G'}</Text>
          </View>
          <View>
            <Text style={styles.userName}>{user?.username}</Text>
            <Text style={styles.userRank}>
              🏅 Rank: {stats?.elo && stats.elo >= 1600 ? 'Chess Master' : stats?.elo && stats.elo >= 1400 ? 'Advanced' : 'Chess Beginner'}
            </Text>
          </View>
          {stats?.elo && (
            <View style={styles.eloBadge}>
              <Text style={styles.eloValue}>⚡ {stats.elo}</Text>
            </View>
          )}
        </View>

        {/* Stats Row */}
        {loading ? (
          <ActivityIndicator color={appColors.accent} size="large" style={{ marginVertical: 30 }} />
        ) : (
          <View style={styles.statsRow}>
            <StatBox label="Played" value={stats?.gamesPlayed ?? 0} color={appColors.accent} colors={appColors} />
            <StatBox label="Wins" value={stats?.gamesWon ?? 0} color="#00ff88" colors={appColors} />
            <StatBox label="Losses" value={stats?.gamesLost ?? 0} color="#ff4444" colors={appColors} />
            <StatBox label="Win %" value={`${winRate}%`} color="#ffd700" colors={appColors} />
          </View>
        )}

        {/* Section Label */}
        <Text style={styles.sectionLabel}>GAMEPLAY</Text>

        {/* Mode Buttons */}
        <TouchableOpacity style={styles.modeBtn} onPress={() => router.push('/(tabs)/level-select')}>
          <Text style={styles.modeBtnIcon}>🤖</Text>
          <View style={styles.modeBtnInfo}>
            <Text style={styles.modeBtnTitle}>Singleplayer</Text>
            <Text style={styles.modeBtnDesc}>Play vs Computer AI</Text>
          </View>
          <Text style={styles.modeBtnArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.modeBtn} onPress={() => router.push('/(tabs)/multiplayer')}>
          <Text style={styles.modeBtnIcon}>👥</Text>
          <View style={styles.modeBtnInfo}>
            <Text style={styles.modeBtnTitle}>Multiplayer</Text>
            <Text style={styles.modeBtnDesc}>Play vs Real Players</Text>
          </View>
          <Text style={styles.modeBtnArrow}>›</Text>
        </TouchableOpacity>

        {/* Section Label */}
        <Text style={styles.sectionLabel}>LEADERBOARD</Text>

        <TouchableOpacity style={styles.leaderboardBtn} onPress={() => router.push('/(tabs)/leaderboard')}>
          <Text style={styles.leaderboardIcon}>🏆</Text>
          <Text style={styles.leaderboardText}>View Top Players</Text>
          <Text style={styles.modeBtnArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.historyBtn} onPress={() => router.push('/(tabs)/history')}>
          <Text style={styles.leaderboardIcon}>📋</Text>
          <Text style={styles.leaderboardText}>Game History</Text>
          <Text style={styles.modeBtnArrow}>›</Text>
        </TouchableOpacity>

        {/* Premium Banner */}
        <TouchableOpacity style={styles.premiumBanner} onPress={() => router.push('/(tabs)/premium')}>
          <Text style={styles.premiumIcon}>👑</Text>
          <View style={styles.premiumInfo}>
            <Text style={styles.premiumTitle}>Elite Memberships</Text>
            <Text style={styles.premiumDesc}>Unlock hints, skins & more</Text>
          </View>
          <Text style={styles.premiumArrow}>›</Text>
        </TouchableOpacity>

        {stats?.winStreak && stats.winStreak > 0 ? (
          <View style={styles.streakBanner}>
            <Text style={styles.streakText}>🔥 {stats.winStreak} Win Streak!</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function StatBox({ label, value, color, colors }: { label: string; value: number | string; color: string; colors: AppThemeColors }) {
  const styles = getStyles(colors);
  return (
    <View style={[styles.statBox, { borderTopColor: color }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoIcon: { fontSize: 22, color: colors.accent },
  logoText: { fontSize: 18, fontWeight: '900', color: colors.text, letterSpacing: 3 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { backgroundColor: colors.card, borderRadius: 8, padding: 8, borderWidth: 1, borderColor: colors.border },
  iconBtnText: { fontSize: 16 },
  logoutBtn: { backgroundColor: 'rgba(255,68,68,0.1)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(255,68,68,0.3)' },
  logoutText: { color: '#ff4444', fontWeight: '700', fontSize: 12 },
  content: { padding: 20, paddingBottom: 100 },
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 20,
  },
  userAvatar: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: colors.accent + '22', borderWidth: 1, borderColor: colors.accent,
    justifyContent: 'center', alignItems: 'center',
  },
  userAvatarText: { fontSize: 20, fontWeight: '800', color: colors.accent },
  userName: { fontSize: 18, fontWeight: '800', color: colors.text },
  userRank: { fontSize: 12, color: '#ffd700', marginTop: 2 },
  eloBadge: { marginLeft: 'auto', backgroundColor: '#ffd70022', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: '#ffd70044' },
  eloValue: { fontSize: 14, fontWeight: '800', color: '#ffd700' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  statBox: {
    flex: 1, backgroundColor: colors.card, borderRadius: 12, padding: 14,
    borderTopWidth: 2, borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  statValue: { fontSize: 22, fontWeight: '900' },
  statLabel: { fontSize: 10, color: colors.subtext, marginTop: 2, fontWeight: '600', textTransform: 'uppercase' },
  sectionLabel: { fontSize: 11, color: colors.accent, fontWeight: '800', letterSpacing: 2, marginBottom: 12, marginTop: 4 },
  modeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10,
  },
  modeBtnIcon: { fontSize: 26 },
  modeBtnInfo: { flex: 1 },
  modeBtnTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  modeBtnDesc: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  modeBtnArrow: { fontSize: 22, color: colors.accent, fontWeight: '300' },
  leaderboardBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10,
  },
  historyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 20,
  },
  leaderboardIcon: { fontSize: 26 },
  leaderboardText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  streakBanner: {
    backgroundColor: '#ff440022', borderRadius: 12, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: '#ff440044',
  },
  streakText: { color: '#ff6644', fontSize: 16, fontWeight: '800' },
  premiumBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.accent + '0d', borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: colors.accent + '44', marginBottom: 20,
  },
  premiumIcon: { fontSize: 26 },
  premiumInfo: { flex: 1 },
  premiumTitle: { fontSize: 15, fontWeight: '800', color: colors.accent },
  premiumDesc: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  premiumArrow: { fontSize: 22, color: colors.accent, fontWeight: '300' },
});
