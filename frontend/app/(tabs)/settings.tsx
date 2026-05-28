import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { authAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useBoardTheme, BOARD_THEMES, PIECE_SETS, AppThemeColors } from '../../context/ThemeContext';

export default function SettingsScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { boardTheme, pieceSet, setBoardTheme, setPieceSet, appColors } = useBoardTheme();
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [saving, setSaving] = useState(false);

  const changePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) return Alert.alert('Error', 'Fill all fields');
    if (newPw.length < 6) return Alert.alert('Error', 'New password must be at least 6 characters');
    if (newPw !== confirmPw) return Alert.alert('Error', 'Passwords do not match');
    if (currentPw === newPw) return Alert.alert('Error', 'New password must be different from current');
    setSaving(true);
    try {
      await authAPI.changePassword({ currentPassword: currentPw, newPassword: newPw });
      Alert.alert('Success', 'Password changed!');
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed');
    }
    setSaving(false);
  };

  const deleteAccount = () => {
    Alert.alert('Delete Account', 'This is permanent and cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await authAPI.deleteAccount();
            await logout();
          } catch { Alert.alert('Error', 'Failed to delete account'); }
        },
      },
    ]);
  };

  const styles = getStyles(appColors);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>← Back</Text></TouchableOpacity>
      <Text style={styles.title}>⚙️ Settings</Text>

      {/* Board Theme */}
      <Text style={styles.sectionTitle}>🎨 Board Theme</Text>
      <View style={styles.themeGrid}>
        {BOARD_THEMES.map(t => (
          <TouchableOpacity
            key={t.id}
            style={[styles.themeCard, boardTheme.id === t.id && styles.themeCardActive]}
            onPress={() => setBoardTheme(t)}
          >
            <View style={styles.themePreview}>
              <View style={[styles.themeSquare, { backgroundColor: t.light }]} />
              <View style={[styles.themeSquare, { backgroundColor: t.dark }]} />
              <View style={[styles.themeSquare, { backgroundColor: t.dark }]} />
              <View style={[styles.themeSquare, { backgroundColor: t.light }]} />
            </View>
            <Text style={[styles.themeLabel, boardTheme.id === t.id && styles.themeLabelActive]}>{t.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Piece Set */}
      <Text style={styles.sectionTitle}>♟ Piece Set</Text>
      <View style={styles.pieceRow}>
        {PIECE_SETS.map(p => (
          <TouchableOpacity
            key={p.id}
            style={[styles.pieceBtn, pieceSet === p.id && styles.pieceBtnActive]}
            onPress={() => setPieceSet(p.id)}
          >
            <Text style={[styles.pieceBtnText, pieceSet === p.id && styles.pieceBtnTextActive]}>{p.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Change Password */}
      <Text style={styles.sectionTitle}>🔒 Change Password</Text>
      <View style={styles.card}>
        <TextInput style={styles.input} placeholder="Current Password" placeholderTextColor={appColors.subtext} secureTextEntry value={currentPw} onChangeText={setCurrentPw} />
        <TextInput style={styles.input} placeholder="New Password" placeholderTextColor={appColors.subtext} secureTextEntry value={newPw} onChangeText={setNewPw} />
        <TextInput style={styles.input} placeholder="Confirm New Password" placeholderTextColor={appColors.subtext} secureTextEntry value={confirmPw} onChangeText={setConfirmPw} />
        <TouchableOpacity style={styles.saveBtn} onPress={changePassword} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Update Password</Text>}
        </TouchableOpacity>
      </View>

      {/* Danger Zone */}
      <Text style={styles.sectionTitle}>⚠️ Danger Zone</Text>
      <TouchableOpacity style={styles.deleteBtn} onPress={deleteAccount}>
        <Text style={styles.deleteBtnText}>🗑 Delete Account</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingTop: 60, paddingBottom: 100 },
  back: { color: colors.accent, fontSize: 16, fontWeight: '600', marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12, marginTop: 8 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  themeCard: {
    width: '30%', backgroundColor: colors.card, borderRadius: 12,
    padding: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  themeCardActive: { borderColor: colors.accent, backgroundColor: colors.accent + '22' },
  themePreview: { flexDirection: 'row', flexWrap: 'wrap', width: 40, height: 40, borderRadius: 6, overflow: 'hidden', marginBottom: 6 },
  themeSquare: { width: 20, height: 20 },
  themeLabel: { color: colors.subtext, fontSize: 11, fontWeight: '600' },
  themeLabelActive: { color: colors.accent },
  pieceRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  pieceBtn: {
    flex: 1, backgroundColor: colors.card, borderRadius: 12,
    padding: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  pieceBtnActive: { borderColor: colors.accent, backgroundColor: colors.accent + '22' },
  pieceBtnText: { color: colors.subtext, fontWeight: '600' },
  pieceBtnTextActive: { color: colors.accent },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 12, marginBottom: 20, borderWidth: 1, borderColor: colors.border },
  input: {
    backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, padding: 14, color: colors.text, fontSize: 15,
  },
  saveBtn: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center' },
  saveBtnText: { color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000' : '#fff', fontWeight: '700', fontSize: 15 },
  deleteBtn: {
    backgroundColor: 'rgba(239,68,68,0.15)', borderRadius: 14, padding: 16,
    alignItems: 'center', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)',
  },
  deleteBtnText: { color: '#ef4444', fontWeight: '700', fontSize: 15 },
});
