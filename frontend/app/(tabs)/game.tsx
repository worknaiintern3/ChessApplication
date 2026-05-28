import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  ActivityIndicator, ScrollView, Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { gameAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';
import ChessBoard from '../../components/ChessBoard';

const { width, height } = Dimensions.get('window');
const IS_TABLET = width >= 768;

const LEVEL_COLORS: Record<string, string> = {
  '1': '#00ff88', '2': '#84cc16', '3': '#ffd700', '4': '#ff8800', '5': '#ff4444',
};
const LEVEL_NAMES: Record<string, string> = {
  '1': 'Beginner', '2': 'Easy', '3': 'Hard', '4': 'Hard', '5': 'Expert',
};

export default function GameScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { appColors } = useBoardTheme();
  const params = useLocalSearchParams<{ level: string; depth: string; hints: string; trial: string }>();
  const [saving, setSaving] = useState(false);
  const [key, setKey] = useState(0);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [currentTurn, setCurrentTurn] = useState<'white' | 'black'>('white');
  const [hintCount, setHintCount] = useState(0);
  const startTime = useRef(Date.now());

  const level = params.level || '1';
  const depth = parseInt(params.depth || '2');
  const hintsOn = params.hints === '1';
  const trialMode = params.trial === '1';
  const levelColor = LEVEL_COLORS[level] || '#00d4ff';
  const levelName = LEVEL_NAMES[level] || 'Beginner';

  const handleGameOver = async (result: 'win' | 'loss' | 'draw', moves: number, pgn: string = '') => {
    const duration = Math.round((Date.now() - startTime.current) / 1000);
    const title = result === 'win' ? '🏆 You Won!' : result === 'loss' ? '😔 You Lost' : '🤝 Draw!';
    const subtitle = `${levelName} · ${moves} moves · ${duration}s`;

    if (trialMode) {
      Alert.alert(title, `${subtitle}\n(Trial — not saved)`, [
        { text: 'Play Again', onPress: restartGame },
        { text: 'Back', onPress: () => router.push('/(tabs)/level-select') },
      ]);
      return;
    }

    setSaving(true);
    try {
      await gameAPI.saveGame({ result, moves, duration, pgn, gameType: 'vs_computer', level: parseInt(level) });
    } catch {}
    setSaving(false);

    Alert.alert(title, subtitle, [
      { text: 'Play Again', onPress: restartGame },
      { text: 'Dashboard', onPress: () => router.push('/(tabs)') },
    ]);
  };

  const restartGame = () => {
    startTime.current = Date.now();
    setKey(k => k + 1);
    setMoveHistory([]);
    setCurrentTurn('white');
    setHintCount(0);
  };

  const handleMoveUpdate = (san: string, turn: 'white' | 'black') => {
    setMoveHistory(prev => [...prev, san]);
    setCurrentTurn(turn);
  };

  // Pair moves for display: [[w1, b1], [w2, b2], ...]
  const movePairs: [string, string?][] = [];
  for (let i = 0; i < moveHistory.length; i += 2) {
    movePairs.push([moveHistory[i], moveHistory[i + 1]]);
  }

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      {/* Top Bar for back navigation and logo */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/level-select')}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.logoRow}>
          <Text style={styles.logoIcon}>♛</Text>
          <Text style={styles.logoText}>OMENXIS</Text>
        </View>
        <View style={styles.topBarRight} />
      </View>

      {!IS_TABLET ? (
        /* MOBILE VERTICAL LAYOUT WITH SCROLLVIEW */
        <ScrollView contentContainerStyle={styles.mobileBody} showsVerticalScrollIndicator={false}>
          {/* Header Card (Players VS Info) */}
          <View style={styles.mobileHeaderCard}>
            <View style={styles.mobileUserSection}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{user?.username?.[0]?.toUpperCase() ?? 'P'}</Text>
              </View>
              <View>
                <Text style={styles.userName}>{user?.username}</Text>
                <Text style={styles.userRank}>Player</Text>
              </View>
            </View>

            <View style={styles.mobileVS}>
              <Text style={styles.vsText}>VS</Text>
            </View>

            <View style={styles.mobileBotSection}>
              <View style={[styles.botBadge, { borderColor: levelColor, backgroundColor: levelColor + '22' }]}>
                <Text style={[styles.botBadgeText, { color: levelColor }]}>BOT LVL {level}</Text>
              </View>
              <Text style={styles.botLabel}>{levelName}</Text>
            </View>
          </View>

          {/* Turn Indicator */}
          <View style={styles.mobileTurnBox}>
            <Text style={styles.mobileTurnText}>
              {currentTurn === 'white' ? "Your Turn (White)" : "Bot Thinking... (Black)"}
            </Text>
          </View>

          {/* Chess Board wrapper */}
          <View style={styles.mobileBoardWrapper}>
            <ChessBoard
              key={key}
              depth={depth}
              hintsOn={hintsOn}
              level={parseInt(level)}
              onGameOver={handleGameOver}
              onMoveUpdate={handleMoveUpdate}
            />
          </View>

          {/* Move History Log */}
          <View style={styles.mobileMoveCard}>
            <Text style={styles.mobileMoveTitle}>Move Log ({moveHistory.length} moves)</Text>
            {movePairs.length === 0 ? (
              <Text style={{ color: appColors.subtext, fontSize: 12 }}>No moves played yet.</Text>
            ) : (
              <View style={styles.mobileMoveContainer}>
                {movePairs.map(([w, b], i) => (
                  <View key={i} style={styles.moveRow}>
                    <Text style={styles.moveNum}>{i + 1}.</Text>
                    <Text style={styles.moveWhite}>{w}</Text>
                    <Text style={styles.moveBlack}>{b ?? '...'}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      ) : (
        /* TABLET LANDSCAPE LAYOUT */
        <View style={styles.body}>
          {/* LEFT SIDEBAR */}
          <View style={styles.sidebar}>
            {/* User card */}
            <View style={styles.userCard}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{user?.username?.[0]?.toUpperCase() ?? 'G'}</Text>
              </View>
              <View>
                <Text style={styles.userName} numberOfLines={1}>{user?.username}</Text>
                <Text style={styles.userRank}>Chess Master</Text>
              </View>
            </View>

            <Text style={styles.sideLabel}>OPPONENT</Text>
            <View style={styles.sideSection}>
              <Text style={styles.sideSectionLabel}>BOT DIFFICULTY</Text>
              <View style={styles.dropdown}>
                <Text style={styles.dropdownText}>Level {level} ({levelName})</Text>
                <Text style={styles.dropdownArrow}>▼</Text>
              </View>
            </View>

            {/* Premium info */}
            <TouchableOpacity style={styles.premiumBtn} onPress={() => router.push('/(tabs)/premium')}>
              <Text style={styles.premiumLabel}>PREMIUM</Text>
              <View style={styles.premiumRow}>
                <Text style={styles.premiumStar}>⭐</Text>
                <Text style={styles.premiumText}>Premium Plans</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* CENTER BOARD */}
          <View style={styles.boardArea}>
            <ChessBoard
              key={key}
              depth={depth}
              hintsOn={hintsOn}
              level={parseInt(level)}
              onGameOver={handleGameOver}
              onMoveUpdate={handleMoveUpdate}
            />
          </View>

          {/* RIGHT PANEL */}
          <View style={styles.rightPanel}>
            {/* Turn Indicator */}
            <View style={styles.turnIndicator}>
              <Text style={styles.turnText}>
                {currentTurn === 'white' ? "White's Turn" : "Black's Turn"}
              </Text>
            </View>

            {/* Move History */}
            <ScrollView style={styles.moveList} showsVerticalScrollIndicator={false}>
              {movePairs.map(([w, b], i) => (
                <View key={i} style={styles.moveRow}>
                  <Text style={styles.moveNum}>{i + 1}</Text>
                  <Text style={styles.moveWhite}>{w}</Text>
                  <Text style={styles.moveBlack}>{b ?? ''}</Text>
                </View>
              ))}
            </ScrollView>

            {/* Controls */}
            <View style={styles.controls}>
              <TouchableOpacity style={styles.ctrlBtn}>
                <Text style={styles.ctrlBtnText}>↩ Undo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ctrlBtn}>
                <Text style={styles.ctrlBtnText}>↪ Redo</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.controls}>
              <TouchableOpacity style={styles.hintBtn}>
                <Text style={styles.hintBtnText}>💡 Hint {hintCount}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.restartBtn} onPress={restartGame}>
                <Text style={styles.restartBtnText}>↺ Restart</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 48, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  backText: { fontSize: 28, color: colors.accent, fontWeight: '300', width: 32 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logoIcon: { fontSize: 18, color: colors.accent },
  logoText: { fontSize: 16, fontWeight: '900', color: colors.text, letterSpacing: 3 },
  topBarRight: { width: 32, alignItems: 'flex-end' },

  /* MOBILE STYLES */
  mobileBody: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 32, alignItems: 'center' },
  mobileHeaderCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    width: '100%', backgroundColor: colors.card, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 12, marginTop: 8,
  },
  mobileUserSection: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  mobileVS: { paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  vsText: { fontSize: 14, fontWeight: '900', color: colors.accent, fontStyle: 'italic' },
  mobileBotSection: { alignItems: 'flex-end', flex: 1 },
  botBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 4 },
  botBadgeText: { fontSize: 12, fontWeight: '800' },
  botLabel: { fontSize: 10, color: colors.subtext, fontWeight: '600' },

  mobileTurnBox: {
    width: '100%', backgroundColor: colors.card, borderRadius: 12, paddingVertical: 10,
    alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: colors.border,
  },
  mobileTurnText: { fontSize: 13, fontWeight: '800', color: colors.text },

  mobileBoardWrapper: { width: '100%', alignItems: 'center', justifyContent: 'center', marginVertical: 8 },

  mobileMoveCard: {
    width: '100%', backgroundColor: colors.card, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginTop: 16,
  },
  mobileMoveTitle: { fontSize: 14, fontWeight: '800', color: colors.accent, marginBottom: 12 },
  mobileMoveContainer: { width: '100%' },

  /* TABLET STYLES */
  body: { flex: 1, flexDirection: 'row' },

  // LEFT SIDEBAR
  sidebar: {
    width: IS_TABLET ? 200 : 130,
    backgroundColor: colors.background,
    borderRightWidth: 1, borderRightColor: colors.border,
    padding: 10,
  },
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.card, borderRadius: 10, padding: 8,
    marginBottom: 14, borderWidth: 1, borderColor: colors.border,
  },
  userAvatar: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: colors.accent + '22', borderWidth: 1, borderColor: colors.accent,
    justifyContent: 'center', alignItems: 'center',
  },
  userAvatarText: { fontSize: 14, fontWeight: '800', color: colors.accent },
  userName: { fontSize: 12, fontWeight: '800', color: colors.text },
  userRank: { fontSize: 9, color: '#ffd700', marginTop: 1 },

  sideLabel: { fontSize: 9, color: colors.accent, fontWeight: '800', letterSpacing: 1.5, marginBottom: 8, marginTop: 4 },
  sideSection: { marginBottom: 10 },
  sideSectionLabel: { fontSize: 9, color: colors.subtext, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  dropdown: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.card, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8,
    borderWidth: 1, borderColor: colors.border,
  },
  dropdownText: { fontSize: 12, color: colors.accent, fontWeight: '700' },
  dropdownArrow: { fontSize: 10, color: colors.subtext },

  leaderboardSection: { marginTop: 8, marginBottom: 10 },
  leaderRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 5,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  leaderMedal: { fontSize: 12, width: 20 },
  leaderName: { flex: 1, fontSize: 10, color: '#cbd5e0', fontWeight: '600' },
  leaderWinBadge: { backgroundColor: colors.border, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  leaderWins: { fontSize: 9, color: colors.accent, fontWeight: '800' },

  premiumBtn: {
    marginTop: 8, backgroundColor: colors.card,
    borderRadius: 10, padding: 10,
    borderWidth: 1, borderColor: '#ffd70033',
  },
  premiumLabel: { fontSize: 9, color: '#ffd700', fontWeight: '800', letterSpacing: 1.5, marginBottom: 6 },
  premiumRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  premiumStar: { fontSize: 14 },
  premiumText: { fontSize: 11, color: colors.text, fontWeight: '700' },

  // CENTER BOARD
  boardArea: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // RIGHT PANEL
  rightPanel: {
    width: IS_TABLET ? 180 : 120,
    backgroundColor: colors.background,
    borderLeftWidth: 1, borderLeftColor: colors.border,
    padding: 10,
  },
  turnIndicator: {
    backgroundColor: colors.card, borderRadius: 8, padding: 10,
    alignItems: 'center', marginBottom: 10,
    borderWidth: 1, borderColor: colors.border,
  },
  turnText: { fontSize: 11, fontWeight: '800', color: colors.text },

  moveList: { flex: 1, marginBottom: 10 },
  moveRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 4, gap: 4,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  moveNum: { fontSize: 10, color: colors.subtext, width: 16, fontWeight: '700' },
  moveWhite: { flex: 1, fontSize: 10, color: colors.text, fontWeight: '600' },
  moveBlack: { flex: 1, fontSize: 10, color: colors.subtext, fontWeight: '600' },

  controls: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  ctrlBtn: {
    flex: 1, backgroundColor: colors.card, borderRadius: 8,
    paddingVertical: 8, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  ctrlBtnText: { fontSize: 10, color: colors.text, fontWeight: '700' },
  hintBtn: {
    flex: 1, backgroundColor: colors.card, borderRadius: 8,
    paddingVertical: 8, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  hintBtnText: { fontSize: 10, color: colors.subtext, fontWeight: '700' },
  restartBtn: {
    flex: 1, backgroundColor: colors.accent, borderRadius: 8,
    paddingVertical: 8, alignItems: 'center',
  },
  restartBtnText: { fontSize: 10, color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000000' : '#ffffff', fontWeight: '800' },
});
