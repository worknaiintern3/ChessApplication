import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';
import { connectSocket, disconnectSocket } from '../../services/socket';

const TIME_CONTROLS = [
  { label: '1 min', value: 60, icon: '⚡' },
  { label: '3 min', value: 180, icon: '🔥' },
  { label: '5 min', value: 300, icon: '⚔️' },
  { label: '10 min', value: 600, icon: '🧠' },
];

export default function MultiplayerScreen() {
  const { user } = useAuth();
  const { appColors } = useBoardTheme();
  const router = useRouter();
  const [mode, setMode] = useState<'menu' | 'waiting' | 'join'>('menu');
  const [roomCode, setRoomCode] = useState('');
  const [createdRoomId, setCreatedRoomId] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedTime, setSelectedTime] = useState(600);

  useEffect(() => { return () => disconnectSocket(); }, []);

  const handleFindGame = () => {
    setLoading(true); setMode('waiting');
    const socket = connectSocket();
    socket.emit('find_game', { username: user?.username, userId: user?.id, timeControl: selectedTime });
    socket.on('game_found', ({ roomId, white, black }: any) => {
      setLoading(false);
      router.push({ pathname: '/(tabs)/multiplayer-game', params: { roomId, white, black, timeControl: selectedTime.toString() } });
    });
    socket.on('waiting', () => setLoading(true));
  };

  const handleCreateRoom = () => {
    setLoading(true);
    const socket = connectSocket();
    socket.emit('create_room', { username: user?.username, userId: user?.id, timeControl: selectedTime });
    socket.on('room_created', ({ roomId }: { roomId: string }) => {
      setCreatedRoomId(roomId); setLoading(false); setMode('waiting');
    });
    socket.on('game_found', ({ roomId, white, black }: any) => {
      router.push({ pathname: '/(tabs)/multiplayer-game', params: { roomId, white, black, timeControl: selectedTime.toString() } });
    });
  };

  const handleJoinRoom = () => {
    const code = roomCode.trim().toUpperCase();
    if (!code || code.length !== 6) return Alert.alert('Error', 'Enter a valid 6-character room code');
    setLoading(true);
    const socket = connectSocket();
    socket.emit('join_room', { roomId: code, username: user?.username, userId: user?.id });
    socket.on('game_found', ({ roomId, white, black }: any) => {
      setLoading(false);
      router.push({ pathname: '/(tabs)/multiplayer-game', params: { roomId, white, black, timeControl: selectedTime.toString() } });
    });
    socket.on('error', ({ message }: { message: string }) => { setLoading(false); Alert.alert('Error', message); });
  };

  const handleCancel = () => { disconnectSocket(); setMode('menu'); setCreatedRoomId(''); setLoading(false); };

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.push('/(tabs)')}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>👥 Play vs People</Text>
      <Text style={styles.subtitle}>Challenge real players online</Text>

      {mode === 'menu' && (
        <>
          {/* Time Control */}
          <Text style={styles.sectionLabel}>⏱ Time Control</Text>
          <View style={styles.timeRow}>
            {TIME_CONTROLS.map(tc => (
              <TouchableOpacity
                key={tc.value}
                style={[styles.timeBtn, selectedTime === tc.value && styles.timeBtnActive]}
                onPress={() => setSelectedTime(tc.value)}
              >
                <Text style={styles.timeIcon}>{tc.icon}</Text>
                <Text style={[styles.timeLabel, selectedTime === tc.value && styles.timeLabelActive]}>{tc.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.options}>
            <TouchableOpacity style={styles.optionCard} onPress={handleFindGame}>
              <Text style={styles.optionIcon}>⚡</Text>
              <Text style={styles.optionTitle}>Quick Match</Text>
              <Text style={styles.optionDesc}>Get matched with a random player instantly</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionCard} onPress={handleCreateRoom}>
              <Text style={styles.optionIcon}>🔒</Text>
              <Text style={styles.optionTitle}>Create Private Room</Text>
              <Text style={styles.optionDesc}>Share room code with a friend to play</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.optionCard, { paddingBottom: 16 }]} onPress={() => setMode('join')}>
              <Text style={styles.optionIcon}>🔗</Text>
              <Text style={styles.optionTitle}>Join Room</Text>
              <Text style={styles.optionDesc}>Enter a room code to join a friend's game</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {mode === 'waiting' && (
        <View style={styles.waitingCard}>
          <ActivityIndicator color={appColors.accent} size="large" />
          <Text style={styles.waitingText}>{createdRoomId ? 'Waiting for opponent...' : 'Finding opponent...'}</Text>
          {createdRoomId ? (
            <View style={styles.roomCodeBox}>
              <Text style={styles.roomCodeLabel}>Share this code with your friend:</Text>
              <Text style={styles.roomCode}>{createdRoomId}</Text>
            </View>
          ) : null}
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {mode === 'join' && (
        <View style={styles.joinCard}>
          <Text style={styles.joinLabel}>Enter Room Code</Text>
          <TextInput
            style={styles.input} placeholder="e.g. ABC123" placeholderTextColor={appColors.subtext}
            value={roomCode} onChangeText={t => setRoomCode(t.toUpperCase())}
            autoCapitalize="characters" maxLength={6}
          />
          <TouchableOpacity style={styles.joinBtn} onPress={handleJoinRoom} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.joinBtnText}>Join Game</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setMode('menu')}>
            <Text style={styles.cancelText}>Back</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 24, paddingTop: 60 },
  backBtn: { marginBottom: 24 },
  backText: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 15, color: colors.subtext, marginBottom: 24 },
  sectionLabel: { color: colors.subtext, fontSize: 13, fontWeight: '600', marginBottom: 10 },
  timeRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  timeBtn: {
    flex: 1, backgroundColor: colors.card, borderRadius: 12,
    padding: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  timeBtnActive: { borderColor: colors.accent, backgroundColor: colors.accent + '22' },
  timeIcon: { fontSize: 18, marginBottom: 4 },
  timeLabel: { color: colors.subtext, fontSize: 12, fontWeight: '600' },
  timeLabelActive: { color: colors.accent },
  options: { gap: 16 },
  optionCard: {
    backgroundColor: colors.card, borderRadius: 18, padding: 22,
    borderWidth: 1, borderColor: colors.border,
  },
  optionIcon: { fontSize: 32, marginBottom: 10 },
  optionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 4 },
  optionDesc: { fontSize: 13, color: colors.subtext },
  waitingCard: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  waitingText: { fontSize: 18, color: colors.subtext, fontWeight: '600' },
  roomCodeBox: {
    backgroundColor: colors.accent + '11', borderRadius: 16, padding: 20,
    alignItems: 'center', borderWidth: 1, borderColor: colors.accent + '44',
  },
  roomCodeLabel: { color: colors.subtext, fontSize: 13, marginBottom: 8 },
  roomCode: { fontSize: 36, fontWeight: '800', color: colors.accent, letterSpacing: 6 },
  cancelBtn: {
    backgroundColor: 'rgba(239,68,68,0.15)', borderRadius: 12, paddingHorizontal: 24,
    paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)',
  },
  cancelText: { color: '#ef4444', fontWeight: '600', fontSize: 15 },
  joinCard: { gap: 16, marginTop: 20 },
  joinLabel: { fontSize: 16, color: colors.subtext, fontWeight: '600' },
  input: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, padding: 16, color: colors.text, fontSize: 24, fontWeight: '800',
    textAlign: 'center', letterSpacing: 6,
  },
  joinBtn: { backgroundColor: colors.accent, borderRadius: 12, padding: 16, alignItems: 'center' },
  joinBtnText: { color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000' : '#fff', fontSize: 16, fontWeight: '700' },
});
