import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { authAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

const AVATARS = ['♔', '♕', '♖', '♗', '♘', '♙', '🧠', '🔥', '⚡', '👑', '🎯', '🏆'];

export default function ProfileScreen() {
  const { user } = useAuth();
  const { appColors } = useBoardTheme();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authAPI.getProfile().then(res => {
      setProfile(res.data);
      setBio(res.data.bio || '');
      setAvatar(res.data.avatar || '♔');
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await authAPI.updateProfile({ bio, avatar });
      setProfile((p: any) => ({ ...p, ...res.data }));
      setEditing(false);
    } catch { Alert.alert('Error', 'Failed to save profile'); }
    setSaving(false);
  };

  const searchUsers = async (q: string) => {
    setSearchQ(q);
    if (q.length < 2) { setSearchResults([]); return; }
    try {
      const res = await authAPI.searchUsers(q);
      setSearchResults(res.data);
    } catch {}
  };

  const sendRequest = async (targetId: string) => {
    try {
      await authAPI.sendFriendRequest(targetId);
      Alert.alert('Sent', 'Friend request sent!');
      setSearchResults([]);
      setSearchQ('');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed');
    }
  };

  const acceptRequest = async (requesterId: string) => {
    try {
      await authAPI.acceptFriendRequest(requesterId);
      const res = await authAPI.getProfile();
      setProfile(res.data);
    } catch {}
  };

  const declineRequest = async (requesterId: string) => {
    try {
      await authAPI.declineFriendRequest(requesterId);
      const res = await authAPI.getProfile();
      setProfile(res.data);
    } catch {}
  };

  const styles = getStyles(appColors);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={appColors.accent} size="large" />
      </View>
    );
  }

  const winRate = profile?.gamesPlayed > 0 ? Math.round((profile.gamesWon / profile.gamesPlayed) * 100) : 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Back</Text>
      </TouchableOpacity>

      {/* Avatar & Name */}
      <View style={styles.avatarRow}>
        <Text style={styles.avatarDisplay}>{profile?.avatar || '♔'}</Text>
        <View>
          <Text style={styles.username}>{profile?.username}</Text>
          <Text style={styles.eloText}>⚡ {profile?.elo} ELO</Text>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(!editing)}>
          <Text style={styles.editBtnText}>{editing ? 'Cancel' : '✏️ Edit'}</Text>
        </TouchableOpacity>
      </View>

      {editing && (
        <View style={styles.editBox}>
          <Text style={styles.label}>Choose Avatar</Text>
          <View style={styles.avatarGrid}>
            {AVATARS.map(a => (
              <TouchableOpacity key={a} style={[styles.avatarOption, avatar === a && styles.avatarSelected]} onPress={() => setAvatar(a)}>
                <Text style={styles.avatarOptionText}>{a}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Bio</Text>
          <TextInput
            style={styles.input} value={bio} onChangeText={setBio}
            placeholder="Tell something about yourself..." placeholderTextColor={appColors.subtext}
            multiline maxLength={120}
          />
          <TouchableOpacity style={styles.saveBtn} onPress={saveProfile} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Profile</Text>}
          </TouchableOpacity>
        </View>
      )}

      {profile?.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

      {/* Stats */}
      <View style={styles.statsGrid}>
        {[
          { label: 'Games', value: profile?.gamesPlayed ?? 0, color: appColors.accent },
          { label: 'Wins', value: profile?.gamesWon ?? 0, color: '#22c55e' },
          { label: 'Win Rate', value: `${winRate}%`, color: '#f59e0b' },
          { label: 'Streak', value: profile?.winStreak ?? 0, color: '#a855f7' },
          { label: 'Best Streak', value: profile?.bestStreak ?? 0, color: '#ec4899' },
          { label: 'Best Level', value: profile?.bestWinLevel ?? 0, color: '#ef4444' },
        ].map(s => (
          <View key={s.label} style={[styles.statCard, { borderTopColor: s.color }]}>
            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Friend Requests */}
      {profile?.friendRequests?.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📬 Friend Requests</Text>
          {profile.friendRequests.map((r: any) => (
            <View key={r._id || r} style={styles.friendRow}>
              <Text style={styles.friendName}>{r.username || r}</Text>
              <View style={styles.friendActions}>
                <TouchableOpacity style={styles.acceptBtn} onPress={() => acceptRequest(r._id || r)}>
                  <Text style={styles.acceptText}>✓</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.declineBtn} onPress={() => declineRequest(r._id || r)}>
                  <Text style={styles.declineText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Friends */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>👥 Friends ({profile?.friends?.length ?? 0})</Text>
        {profile?.friends?.map((f: any) => (
          <View key={f._id} style={styles.friendRow}>
            <Text style={styles.friendName}>{f.username}</Text>
            <Text style={styles.friendElo}>⚡ {f.elo}</Text>
          </View>
        ))}
      </View>

      {/* Add Friend */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔍 Find Players</Text>
        <TextInput
          style={styles.input} value={searchQ} onChangeText={searchUsers}
          placeholder="Search by username..." placeholderTextColor={appColors.subtext}
        />
        {searchResults.map(u => (
          <View key={u._id} style={styles.friendRow}>
            <Text style={styles.friendName}>{u.username} · ⚡{u.elo}</Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => sendRequest(u._id)}>
              <Text style={styles.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingTop: 60, paddingBottom: 100 },
  center: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  back: { color: colors.accent, fontSize: 16, fontWeight: '600', marginBottom: 24 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  avatarDisplay: { fontSize: 56 },
  username: { fontSize: 22, fontWeight: '800', color: colors.text },
  eloText: { fontSize: 14, color: '#f59e0b', fontWeight: '700', marginTop: 2 },
  editBtn: { marginLeft: 'auto', backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  editBtnText: { color: colors.text, fontWeight: '600' },
  bio: { color: colors.subtext, fontSize: 14, marginBottom: 20, fontStyle: 'italic' },
  editBox: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 20, gap: 10, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.subtext, fontSize: 13, fontWeight: '600' },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatarOption: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  avatarSelected: { borderColor: colors.accent, backgroundColor: colors.accent + '22' },
  avatarOptionText: { fontSize: 24 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, color: colors.text, fontSize: 14 },
  saveBtn: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center' },
  saveBtnText: { color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000' : '#fff', fontWeight: '700' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  statCard: { flex: 1, minWidth: '30%', backgroundColor: colors.card, borderRadius: 12, padding: 14, borderTopWidth: 3, borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.subtext, marginTop: 2 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12 },
  friendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  friendName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  friendElo: { color: '#f59e0b', fontSize: 13 },
  friendActions: { flexDirection: 'row', gap: 8 },
  acceptBtn: { backgroundColor: 'rgba(34,197,94,0.2)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  acceptText: { color: '#22c55e', fontWeight: '700' },
  declineBtn: { backgroundColor: 'rgba(239,68,68,0.2)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  declineText: { color: '#ef4444', fontWeight: '700' },
  addBtn: { backgroundColor: colors.accent + '22', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: colors.accent + '44' },
  addBtnText: { color: colors.accent, fontWeight: '600', fontSize: 13 },
});
