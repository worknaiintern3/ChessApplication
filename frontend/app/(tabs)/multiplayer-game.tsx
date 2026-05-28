import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  TextInput, FlatList, KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { Chess, Square } from 'chess.js';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getSocket, disconnectSocket } from '../../services/socket';
import { gameAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

interface ChatMsg { username: string; message: string; time: number; }

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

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

import { Dimensions } from 'react-native';
const BOARD_SIZE = Math.min(Dimensions.get('window').width - 32, 400);
const SQ = BOARD_SIZE / 8;

export default function MultiplayerGameScreen() {
  const { roomId, white, black, timeControl } = useLocalSearchParams<{
    roomId: string; white: string; black: string; timeControl?: string;
  }>();
  const router = useRouter();
  const { user } = useAuth();
  const { boardTheme, pieceSet, appColors } = useBoardTheme();
  const chessRef = useRef(new Chess());
  const [fen, setFen] = useState(chessRef.current.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<Set<Square>>(new Set());
  const [myColor, setMyColor] = useState<'white' | 'black'>('white');
  const [status, setStatus] = useState('Connecting...');
  const [whiteTime, setWhiteTime] = useState(parseInt(timeControl || '600'));
  const [blackTime, setBlackTime] = useState(parseInt(timeControl || '600'));
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsg, setChatMsg] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [drawOffered, setDrawOffered] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const pgnRef = useRef('');

  const saveResult = async (result: 'win' | 'loss' | 'draw') => {
    try {
      const opponent = myColor === 'white' ? black : white;
      await gameAPI.saveGame({
        result,
        moves: chessRef.current.history().length,
        duration: 0,
        pgn: pgnRef.current,
        gameType: 'multiplayer',
        opponent: (opponent || 'Opponent').slice(0, 30),
      });
    } catch {}
  };

  useEffect(() => {
    const socket = getSocket();
    const chess = chessRef.current;

    socket.on('assign_color', ({ color }: { color: 'white' | 'black' }) => {
      setMyColor(color);
      setStatus(color === 'white' ? 'Your turn (White)' : 'Waiting for White...');
    });

    socket.on('opponent_move', ({ move }: { move: string }) => {
      if (!move || typeof move !== 'string' || move.length > 10) return;
      try {
        chess.move(move);
        setFen(chess.fen());
        setStatus('Your turn');
      } catch {}
    });

    socket.on('timer_update', ({ whiteTime: wt, blackTime: bt }: { whiteTime: number; blackTime: number }) => {
      setWhiteTime(wt); setBlackTime(bt);
    });

    socket.on('time_out', ({ loser }: { loser: string }) => {
      if (gameOver) return;
      setGameOver(true);
      const iLost = loser === myColor;
      saveResult(iLost ? 'loss' : 'win');
      Alert.alert(iLost ? '⏰ Time Out!' : '🏆 You Win!', iLost ? 'You ran out of time.' : 'Opponent timed out!', [
        { text: 'Back to Lobby', onPress: () => router.push('/(tabs)/multiplayer') },
      ]);
    });

    socket.on('draw_offered', () => setDrawOffered(true));
    socket.on('draw_declined', () => Alert.alert('Draw Declined', 'Opponent declined the draw offer.'));

    socket.on('opponent_resigned', () => {
      if (gameOver) return;
      setGameOver(true);
      saveResult('win');
      Alert.alert('🏆 Opponent Resigned!', 'You win!', [
        { text: 'Back to Lobby', onPress: () => router.push('/(tabs)/multiplayer') },
      ]);
    });

    socket.on('game_ended', ({ result, pgn }: { result: string; pgn?: string }) => {
      if (gameOver) return;
      setGameOver(true);
      if (pgn) pgnRef.current = pgn;
      let myResult: 'win' | 'loss' | 'draw' = 'draw';
      if (result === 'white_wins') myResult = myColor === 'white' ? 'win' : 'loss';
      else if (result === 'black_wins') myResult = myColor === 'black' ? 'win' : 'loss';
      saveResult(myResult);
    });

    socket.on('chat_message', (msg: ChatMsg) => setMessages(prev => [...prev, msg]));

    socket.on('opponent_disconnected', () => {
      if (gameOver) return;
      setGameOver(true);
      saveResult('win');
      Alert.alert('Opponent Left', 'Your opponent disconnected. You win!', [
        { text: 'Back to Lobby', onPress: () => router.push('/(tabs)/multiplayer') },
      ]);
    });

    return () => {
      socket.off('assign_color'); socket.off('opponent_move');
      socket.off('timer_update'); socket.off('time_out');
      socket.off('draw_offered'); socket.off('draw_declined');
      socket.off('opponent_resigned'); socket.off('game_ended');
      socket.off('chat_message'); socket.off('opponent_disconnected');
    };
  }, [myColor, gameOver]);

  const playerColor = myColor === 'white' ? 'w' : 'b';

  const onSquarePress = (sq: Square) => {
    const chess = chessRef.current;
    if (chess.turn() !== playerColor || gameOver) return;

    if (!selected) {
      const piece = chess.get(sq);
      if (!piece || piece.color !== playerColor) return;
      const moves = chess.moves({ square: sq, verbose: true });
      setSelected(sq);
      setValidMoves(new Set(moves.map(m => m.to as Square)));
    } else {
      if (sq === selected) { setSelected(null); setValidMoves(new Set()); return; }
      try {
        const move = chess.move({ from: selected, to: sq, promotion: 'q' });
        if (move) {
          setFen(chess.fen());
          setSelected(null); setValidMoves(new Set());
          pgnRef.current = chess.pgn();
          getSocket().emit('make_move', { roomId, move: move.san, fen: chess.fen(), san: move.san });
          setStatus("Opponent's turn");
          if (chess.isGameOver()) {
            setGameOver(true);
            const result = chess.isCheckmate() ? 'win' : 'draw';
            saveResult(result);
            getSocket().emit('game_over', { roomId, result: chess.isCheckmate() ? `${myColor}_wins` : 'draw', pgn: chess.pgn() });
          }
        }
      } catch {
        const piece = chess.get(sq);
        if (piece && piece.color === playerColor) {
          const moves = chess.moves({ square: sq, verbose: true });
          setSelected(sq);
          setValidMoves(new Set(moves.map(m => m.to as Square)));
        } else {
          setSelected(null); setValidMoves(new Set());
        }
      }
    }
  };

  const board = chessRef.current.board();
  const displayBoard = myColor === 'black' ? [...board].reverse().map(row => [...row].reverse()) : board;
  const displayRanks = myColor === 'black' ? [...RANKS].reverse() : RANKS;
  const displayFiles = myColor === 'black' ? [...FILES].reverse() : FILES;

  const offerDraw = () => {
    Alert.alert('Offer Draw', 'Send a draw offer?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Offer', onPress: () => getSocket().emit('offer_draw', { roomId }) },
    ]);
  };

  const resign = () => {
    Alert.alert('Resign', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Resign', style: 'destructive', onPress: () => {
        getSocket().emit('resign', { roomId });
        saveResult('loss');
        router.push('/(tabs)/multiplayer');
      }},
    ]);
  };

  const sendChat = () => {
    const trimmed = chatMsg.trim().slice(0, 200);
    if (!trimmed) return;
    getSocket().emit('send_chat', { roomId, message: trimmed, username: user?.username });
    setChatMsg('');
  };

  const styles = getStyles(appColors);
  const pieceMap = pieceSet === 'letters' ? PIECE_LETTERS : PIECES;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { disconnectSocket(); router.push('/(tabs)/multiplayer'); }}>
          <Text style={styles.back}>← Leave</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.roomId}>Room: {roomId}</Text>
          <Text style={styles.players}>{white} ⚪ vs ⚫ {black}</Text>
        </View>
        <View style={[styles.colorBadge, { backgroundColor: myColor === 'white' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.4)' }]}>
          <Text style={styles.colorText}>{myColor === 'white' ? '⚪' : '⚫'} You</Text>
        </View>
      </View>

      {/* Timers */}
      <View style={styles.timers}>
        <View style={[styles.timerBox, myColor === 'black' ? styles.timerActive : null]}>
          <Text style={styles.timerLabel}>⚫ {black}</Text>
          <Text style={[styles.timerValue, blackTime <= 30 ? styles.timerLow : null]}>{formatTime(blackTime)}</Text>
        </View>
        <View style={[styles.timerBox, myColor === 'white' ? styles.timerActive : null]}>
          <Text style={styles.timerLabel}>⚪ {white}</Text>
          <Text style={[styles.timerValue, whiteTime <= 30 ? styles.timerLow : null]}>{formatTime(whiteTime)}</Text>
        </View>
      </View>

      <View style={styles.statusBar}>
        <Text style={styles.statusText}>{status}</Text>
      </View>

      {/* Native Chess Board */}
      <View style={styles.board}>
        {displayRanks.map((rank, ri) => (
          <View key={rank} style={styles.row}>
            {displayFiles.map((file, fi) => {
              const sq = (file + rank) as Square;
              const piece = displayBoard[ri][fi];
              const isLight = (ri + fi) % 2 === 0;
              const isSelected = selected === sq;
              const isValid = validMoves.has(sq);
              const isCapture = isValid && !!piece;
              return (
                <TouchableOpacity
                  key={sq}
                  style={[
                    styles.square,
                    { backgroundColor: isSelected ? '#ffd700' : isLight ? boardTheme.light : boardTheme.dark },
                  ]}
                  onPress={() => onSquarePress(sq)}
                  activeOpacity={0.85}
                >
                  {piece && (
                    <Text style={[styles.piece, piece.color === 'w' ? styles.wp : styles.bp]}>
                      {pieceMap[piece.color + piece.type]}
                    </Text>
                  )}
                  {isValid && !isCapture && <View style={styles.moveDot} />}
                  {isCapture && <View style={styles.captureRing} />}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={offerDraw}>
          <Text style={styles.actionText}>🤝 Draw</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => setChatOpen(true)}>
          <Text style={styles.actionText}>💬 Chat {messages.length > 0 ? `(${messages.length})` : ''}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.resignBtn]} onPress={resign}>
          <Text style={styles.actionText}>🏳️ Resign</Text>
        </TouchableOpacity>
      </View>

      {/* Draw Offer Modal */}
      <Modal visible={drawOffered} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>🤝 Draw Offered</Text>
            <Text style={styles.modalSub}>Your opponent is offering a draw.</Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.acceptBtn} onPress={() => { setDrawOffered(false); getSocket().emit('accept_draw', { roomId }); }}>
                <Text style={styles.modalBtnText}>Accept</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.declineBtn} onPress={() => { setDrawOffered(false); getSocket().emit('decline_draw', { roomId }); }}>
                <Text style={styles.modalBtnText}>Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Chat Modal */}
      <Modal visible={chatOpen} transparent animationType="slide">
        <View style={styles.chatOverlay}>
          <View style={styles.chatBox}>
            <View style={styles.chatHeader}>
              <Text style={styles.chatTitle}>💬 Chat</Text>
              <TouchableOpacity onPress={() => setChatOpen(false)}>
                <Text style={styles.chatClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={messages} keyExtractor={(_, i) => i.toString()} style={styles.chatList}
              renderItem={({ item }) => (
                <View style={[styles.chatMsg, item.username === user?.username ? styles.chatMine : styles.chatTheirs]}>
                  <Text style={styles.chatUser}>{item.username}</Text>
                  <Text style={styles.chatText}>{item.message}</Text>
                </View>
              )}
            />
            <View style={styles.chatInput}>
              <TextInput
                style={styles.chatField} value={chatMsg} onChangeText={setChatMsg}
                placeholder="Type a message..." placeholderTextColor={appColors.subtext} onSubmitEditing={sendChat}
              />
              <TouchableOpacity style={styles.sendBtn} onPress={sendChat}>
                <Text style={styles.sendText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 56, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  back: { color: '#ef4444', fontSize: 15, fontWeight: '600' },
  headerCenter: { alignItems: 'center' },
  roomId: { color: colors.subtext, fontSize: 12 },
  players: { color: colors.text, fontSize: 14, fontWeight: '700' },
  colorBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  colorText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  timers: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  timerBox: { flex: 1, backgroundColor: colors.card, borderRadius: 10, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  timerActive: { borderColor: colors.accent, backgroundColor: colors.accent + '1a' },
  timerLabel: { color: colors.subtext, fontSize: 11, marginBottom: 2 },
  timerValue: { color: colors.text, fontSize: 22, fontWeight: '800' },
  timerLow: { color: '#ef4444' },
  statusBar: { backgroundColor: colors.accent + '11', padding: 8, alignItems: 'center' },
  statusText: { color: colors.accent, fontSize: 14, fontWeight: '600' },
  board: { width: BOARD_SIZE, height: BOARD_SIZE, alignSelf: 'center', borderWidth: 3, borderColor: colors.border, borderRadius: 4, overflow: 'hidden', marginVertical: 8 },
  row: { flexDirection: 'row' },
  square: { width: SQ, height: SQ, justifyContent: 'center', alignItems: 'center' },
  piece: { fontSize: SQ * 0.72, textAlign: 'center', includeFontPadding: false },
  wp: { color: '#ffe066', textShadowColor: '#b8860b', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 4 },
  bp: { color: '#1a1a2e', textShadowColor: '#555', textShadowOffset: { width: 0.5, height: 0.5 }, textShadowRadius: 2 },
  moveDot: { width: SQ * 0.32, height: SQ * 0.32, borderRadius: SQ * 0.16, backgroundColor: 'rgba(34,197,94,0.8)', position: 'absolute' },
  captureRing: { width: SQ * 0.9, height: SQ * 0.9, borderRadius: SQ * 0.45, borderWidth: 4, borderColor: 'rgba(239,68,68,0.9)', position: 'absolute' },
  actions: { flexDirection: 'row', padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: colors.border },
  actionBtn: { flex: 1, backgroundColor: colors.card, borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  resignBtn: { backgroundColor: 'rgba(239,68,68,0.15)', borderColor: 'rgba(239,68,68,0.3)' },
  actionText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { backgroundColor: colors.card, borderRadius: 20, padding: 28, alignItems: 'center', width: '80%', borderWidth: 1, borderColor: colors.border },
  modalTitle: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 8 },
  modalSub: { color: colors.subtext, fontSize: 14, marginBottom: 24, textAlign: 'center' },
  modalBtns: { flexDirection: 'row', gap: 12 },
  acceptBtn: { backgroundColor: '#22c55e', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  declineBtn: { backgroundColor: '#ef4444', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  modalBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  chatOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  chatBox: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, height: '60%', borderWidth: 1, borderColor: colors.border },
  chatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  chatTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  chatClose: { color: colors.subtext, fontSize: 20 },
  chatList: { flex: 1, padding: 12 },
  chatMsg: { marginBottom: 8, maxWidth: '80%', borderRadius: 12, padding: 10 },
  chatMine: { backgroundColor: colors.accent, alignSelf: 'flex-end' },
  chatTheirs: { backgroundColor: colors.border, alignSelf: 'flex-start' },
  chatUser: { color: colors.subtext, fontSize: 11, marginBottom: 2 },
  chatText: { color: colors.background === '#000000' || colors.background === '#0f172a' ? '#fff' : '#000', fontSize: 14 },
  chatInput: { flexDirection: 'row', padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: colors.border },
  chatField: { flex: 1, backgroundColor: colors.background, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, color: colors.text, fontSize: 14, borderWidth: 1, borderColor: colors.border },
  sendBtn: { backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  sendText: { color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000' : '#fff', fontWeight: '700' },
});
