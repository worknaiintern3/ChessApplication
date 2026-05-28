import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Chess } from 'chess.js';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');
const BOARD_SIZE = Math.min(width - 32, 360);
const SQ = BOARD_SIZE / 8;

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const PIECES: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

const PIECE_LETTERS: Record<string, string> = {
  wk: 'K', wq: 'Q', wr: 'R', wb: 'B', wn: 'N', wp: 'P',
  bk: 'k', bq: 'q', br: 'r', bb: 'b', bn: 'n', bp: 'p',
};

export default function PgnViewerScreen() {
  const { pgn } = useLocalSearchParams<{ pgn: string }>();
  const router = useRouter();
  const { boardTheme, pieceSet, appColors } = useBoardTheme();

  const moves = useMemo(() => {
    if (!pgn || typeof pgn !== 'string') return [];
    const c = new Chess();
    try {
      c.loadPgn(pgn.trim());
      return c.history();
    } catch {
      return [];
    }
  }, [pgn]);

  const [step, setStep] = useState(0);

  const board = useMemo(() => {
    const c = new Chess();
    const safeStep = Math.min(step, moves.length);
    for (let i = 0; i < safeStep; i++) {
      try { c.move(moves[i]); } catch { break; }
    }
    return c.board();
  }, [step, moves]);

  const styles = getStyles(appColors);
  const pieceMap = pieceSet === 'letters' ? PIECE_LETTERS : PIECES;

  if (!pgn || moves.length === 0) {
    return (
      <View style={styles.container}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>← Back</Text></TouchableOpacity>
        <Text style={styles.empty}>No PGN data available for this game.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>← Back</Text></TouchableOpacity>
      <Text style={styles.title}>▶ Game Replay</Text>
      <Text style={styles.moveCount}>Move {step} / {moves.length}</Text>

      {/* Board */}
      <View style={[styles.board, { borderColor: appColors.accent + '44' }]}>
        {RANKS.map((rank, ri) => (
          <View key={rank} style={styles.row}>
            {FILES.map((file, fi) => {
              const piece = board[ri][fi];
              const isLight = (ri + fi) % 2 === 0;
              return (
                <View key={file + rank} style={[styles.square, { backgroundColor: isLight ? boardTheme.light : boardTheme.dark }]}>
                  {piece && (
                    <Text style={[styles.piece, piece.color === 'w' ? styles.wp : styles.bp]}>
                      {pieceMap[piece.color + piece.type]}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.btn} onPress={() => setStep(0)} disabled={step === 0}>
          <Text style={styles.btnText}>⏮</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
          <Text style={styles.btnText}>◀</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => setStep(s => Math.min(moves.length, s + 1))} disabled={step === moves.length}>
          <Text style={styles.btnText}>▶</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => setStep(moves.length)} disabled={step === moves.length}>
          <Text style={styles.btnText}>⏭</Text>
        </TouchableOpacity>
      </View>

      {/* Move List */}
      <ScrollView style={styles.moveList} contentContainerStyle={styles.moveListContent}>
        <View style={styles.moveGrid}>
          {moves.map((m, i) => (
            <TouchableOpacity key={i} style={[styles.moveChip, step === i + 1 && styles.moveChipActive]} onPress={() => setStep(i + 1)}>
              <Text style={[styles.moveText, step === i + 1 && styles.moveTextActive]}>
                {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ''}{m}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16, paddingTop: 60 },
  back: { color: colors.accent, fontSize: 18, fontWeight: '600', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: 4 },
  moveCount: { color: colors.subtext, fontSize: 13, marginBottom: 16 },
  empty: { color: colors.subtext, textAlign: 'center', marginTop: 40, fontSize: 16 },
  board: { width: BOARD_SIZE, height: BOARD_SIZE, alignSelf: 'center', borderWidth: 2, borderRadius: 4, overflow: 'hidden', marginBottom: 16 },
  row: { flexDirection: 'row' },
  square: { width: SQ, height: SQ, justifyContent: 'center', alignItems: 'center' },
  piece: { fontSize: SQ * 0.72, textAlign: 'center', includeFontPadding: false },
  wp: { color: '#ffe066', textShadowColor: '#b8860b', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 4 },
  bp: { color: '#1a1a2e', textShadowColor: '#555', textShadowOffset: { width: 0.5, height: 0.5 }, textShadowRadius: 2 },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 16 },
  btn: { backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, borderWidth: 1, borderColor: colors.border },
  btnText: { color: colors.text, fontSize: 18, fontWeight: '700' },
  moveList: { flex: 1 },
  moveListContent: { paddingBottom: 20 },
  moveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  moveChip: { backgroundColor: colors.card, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: colors.border },
  moveChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  moveText: { color: colors.subtext, fontSize: 13 },
  moveTextActive: { color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000000' : '#ffffff', fontWeight: '700' },
});
