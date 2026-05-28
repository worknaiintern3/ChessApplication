import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, FlatList, Dimensions, Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useBoardTheme, AppThemeColors } from '../context/ThemeContext';
import { adminAPI } from '../services/api';

const { width } = Dimensions.get('window');

interface Stats {
  totalUsers: number;
  totalAdmins: number;
  totalGames: number;
  averageElo: number;
  vsComputerGames: number;
  multiplayerGames: number;
}

interface UserData {
  _id: string;
  username: string;
  email: string;
  elo: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  winStreak: number;
  createdAt: string;
  avatar?: string;
}

interface GameLog {
  _id: string;
  player: {
    username: string;
    email: string;
    elo: number;
  } | null;
  result: 'win' | 'loss' | 'draw';
  moves: number;
  duration: number;
  gameType: 'vs_computer' | 'multiplayer';
  level: number;
  opponent: string;
  eloChange: number;
  playedAt: string;
}

export default function AdminScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { appColors } = useBoardTheme();
  
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'games'>('stats');
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<UserData[]>([]);
  const [games, setGames] = useState<GameLog[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editingElo, setEditingElo] = useState('');

  const styles = getStyles(appColors);

  // Fetch all admin data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, gamesRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(),
        adminAPI.getGames()
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setGames(gamesRes.data);
    } catch (error) {
      console.error('Failed to load admin data:', error);
      Alert.alert('Error', 'Failed to retrieve admin control center data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to sign out from the Admin Panel?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        }
      }
    ]);
  };

  const handleDeleteUser = (userId: string, username: string) => {
    Alert.alert('Delete Student Account', `Are you sure you want to permanently delete user "${username}" and all of their chess records?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminAPI.deleteUser(userId);
            Alert.alert('Success', 'Student account successfully deleted.');
            fetchData(); // Refresh lists
          } catch (err) {
            Alert.alert('Error', 'Failed to delete student.');
          }
        }
      }
    ]);
  };

  const handleUpdateElo = async (userId: string) => {
    const eloNum = parseInt(editingElo, 10);
    if (isNaN(eloNum) || eloNum < 100 || eloNum > 3000) {
      return Alert.alert('Invalid ELO', 'Please enter a valid rating between 100 and 3000.');
    }
    try {
      await adminAPI.updateUser(userId, { elo: eloNum });
      Alert.alert('Success', 'User ELO successfully updated.');
      setEditingUserId(null);
      setEditingElo('');
      fetchData(); // Refresh data
    } catch (err) {
      Alert.alert('Error', 'Failed to update ELO rating.');
    }
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s}s`;
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      {/* Top Banner */}
      <View style={styles.topBar}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.crownIcon}>👑</Text>
          <View>
            <Text style={styles.adminTitle}>OMENXIS ADMIN</Text>
            <Text style={styles.adminSubtitle}>Enterprise Control Panel</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Top Navigation Tab Bar */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'stats' && styles.activeTabButton]}
          onPress={() => setActiveTab('stats')}
        >
          <Text style={[styles.tabText, activeTab === 'stats' && styles.activeTabText]}>📈 Overview</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'users' && styles.activeTabButton]}
          onPress={() => setActiveTab('users')}
        >
          <Text style={[styles.tabText, activeTab === 'users' && styles.activeTabText]}>👥 Students ({users.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'games' && styles.activeTabButton]}
          onPress={() => setActiveTab('games')}
        >
          <Text style={[styles.tabText, activeTab === 'games' && styles.activeTabText]}>📋 Win Logs</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={appColors.accent} size="large" />
          <Text style={styles.loadingText}>Fetching secure admin registers...</Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {activeTab === 'stats' && (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              {/* Stats Grid */}
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statEmoji}>👥</Text>
                  <Text style={styles.statVal}>{stats?.totalUsers ?? 0}</Text>
                  <Text style={styles.statLbl}>Active Students</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statEmoji}>🎮</Text>
                  <Text style={styles.statVal}>{stats?.totalGames ?? 0}</Text>
                  <Text style={styles.statLbl}>Total Matches</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statEmoji}>⚡</Text>
                  <Text style={styles.statVal}>{stats?.averageElo ?? 1200}</Text>
                  <Text style={styles.statLbl}>Average ELO</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statEmoji}>🤖</Text>
                  <Text style={styles.statVal}>{stats?.vsComputerGames ?? 0}</Text>
                  <Text style={styles.statLbl}>AI Matches</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statEmoji}>👥</Text>
                  <Text style={styles.statVal}>{stats?.multiplayerGames ?? 0}</Text>
                  <Text style={styles.statLbl}>Multiplayer Games</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statEmoji}>👑</Text>
                  <Text style={styles.statVal}>{stats?.totalAdmins ?? 1}</Text>
                  <Text style={styles.statLbl}>Admin Accounts</Text>
                </View>
              </View>

              {/* Platform Status Section */}
              <View style={styles.sectionHeaderContainer}>
                <Text style={styles.sectionTitle}>SYSTEM OVERVIEW</Text>
              </View>
              <View style={styles.systemStatusCard}>
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>Database Service</Text>
                  <Text style={styles.statusActive}>● Online</Text>
                </View>
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>Socket.io Server</Text>
                  <Text style={styles.statusActive}>● Connected</Text>
                </View>
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>Client Adaptability</Text>
                  <Text style={styles.statusActive}>● Stable</Text>
                </View>
              </View>
            </ScrollView>
          )}

          {activeTab === 'users' && (
            <View style={{ flex: 1 }}>
              {/* Search Bar */}
              <View style={styles.searchContainer}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search students by username or email..."
                  placeholderTextColor={appColors.subtext}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                  <View style={styles.userCard}>
                    <View style={styles.userMainRow}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>{item.username[0].toUpperCase()}</Text>
                      </View>
                      <View style={styles.userInfoCol}>
                        <Text style={styles.userUsername}>{item.username}</Text>
                        <Text style={styles.userEmail}>{item.email}</Text>
                        <Text style={styles.userDate}>Joined: {new Date(item.createdAt).toLocaleDateString()}</Text>
                      </View>
                      <View style={styles.userRatingBadge}>
                        <Text style={styles.userEloText}>⚡ {item.elo}</Text>
                      </View>
                    </View>

                    <View style={styles.userStatsRow}>
                      <Text style={styles.userStatText}>🎮 Played: <Text style={{fontWeight: '800'}}>{item.gamesPlayed}</Text></Text>
                      <Text style={styles.userStatText}>🟢 Won: <Text style={{fontWeight: '800', color: '#00ff88'}}>{item.gamesWon}</Text></Text>
                      <Text style={styles.userStatText}>🔴 Lost: <Text style={{fontWeight: '800', color: '#ff4444'}}>{item.gamesLost}</Text></Text>
                      <Text style={styles.userStatText}>🔥 Streak: <Text style={{fontWeight: '800', color: '#ffd700'}}>{item.winStreak}</Text></Text>
                    </View>

                    {/* Edit ELO Form */}
                    {editingUserId === item._id ? (
                      <View style={styles.eloEditRow}>
                        <TextInput
                          style={styles.eloInput}
                          placeholder="New ELO (e.g. 1500)"
                          placeholderTextColor={appColors.subtext}
                          keyboardType="numeric"
                          value={editingElo}
                          onChangeText={setEditingElo}
                          autoFocus
                        />
                        <TouchableOpacity style={styles.saveEloBtn} onPress={() => handleUpdateElo(item._id)}>
                          <Text style={styles.saveEloText}>Save</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.cancelEloBtn} onPress={() => setEditingUserId(null)}>
                          <Text style={styles.cancelEloText}>Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={styles.userActionRow}>
                        <TouchableOpacity style={styles.editBtn} onPress={() => {
                          setEditingUserId(item._id);
                          setEditingElo(item.elo.toString());
                        }}>
                          <Text style={styles.editText}>✏️ Edit ELO</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.deleteUserBtn} onPress={() => handleDeleteUser(item._id, item.username)}>
                          <Text style={styles.deleteUserText}>🗑 Delete Account</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No registered students found.</Text>
                  </View>
                }
              />
            </View>
          )}

          {activeTab === 'games' && (
            <FlatList
              data={games}
              keyExtractor={(item) => item._id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <View style={styles.gameCard}>
                  <View style={styles.gameHeaderRow}>
                    <Text style={styles.gameDateText}>{formatDate(item.playedAt)}</Text>
                    <View style={[
                      styles.gameResultBadge,
                      item.result === 'win' && styles.badgeWin,
                      item.result === 'loss' && styles.badgeLoss,
                      item.result === 'draw' && styles.badgeDraw,
                    ]}>
                      <Text style={styles.gameResultText}>{item.result.toUpperCase()}</Text>
                    </View>
                  </View>

                  <View style={styles.gameMatchRow}>
                    <View style={styles.playerInfoBox}>
                      <Text style={styles.matchPlayerName}>{item.player?.username ?? 'Deleted Student'}</Text>
                      <Text style={styles.matchPlayerElo}>Rating: {item.player?.elo ?? 'N/A'}</Text>
                    </View>

                    <Text style={styles.vsText}>VS</Text>

                    <View style={styles.playerInfoBox}>
                      <Text style={styles.matchPlayerName}>{item.opponent || 'Computer AI'}</Text>
                      <Text style={styles.matchPlayerElo}>
                        {item.gameType === 'vs_computer' ? `Level ${item.level}` : 'Multiplayer'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.gameDetailsRow}>
                    <Text style={styles.detailText}>🎮 Type: <Text style={{fontWeight: '800'}}>{item.gameType === 'vs_computer' ? 'Computer' : 'P2P Online'}</Text></Text>
                    <Text style={styles.detailText}>♟ Moves: <Text style={{fontWeight: '800'}}>{item.moves}</Text></Text>
                    <Text style={styles.detailText}>⏱ Time: <Text style={{fontWeight: '800'}}>{formatDuration(item.duration)}</Text></Text>
                    {item.eloChange !== 0 && (
                      <Text style={[
                        styles.detailText, 
                        {color: item.eloChange > 0 ? '#00ff88' : '#ff4444'}
                      ]}>
                        ELO: {item.eloChange > 0 ? `+${item.eloChange}` : item.eloChange}
                      </Text>
                    )}
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No historical match logs found.</Text>
                </View>
              }
            />
          )}
        </View>
      )}

      {/* Admin Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.bottomBtn} onPress={() => Alert.alert('Platform Status', 'All database & websocket endpoints are synchronized with standard SSL.')}>
          <Text style={styles.bottomEmoji}>🛡️</Text>
          <Text style={styles.bottomLabel}>Secured</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomBtn} onPress={fetchData}>
          <Text style={styles.bottomEmoji}>🔄</Text>
          <Text style={styles.bottomLabel}>Sync Logs</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomBtn} onPress={() => Alert.alert('Admin Console', 'Omenxis Admin Portal v1.0. All interactions logged.')}>
          <Text style={styles.bottomEmoji}>⚙️</Text>
          <Text style={styles.bottomLabel}>Console</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  crownIcon: {
    fontSize: 28,
  },
  adminTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 2,
  },
  adminSubtitle: {
    fontSize: 11,
    color: colors.accent,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  logoutBtn: {
    backgroundColor: 'rgba(255,68,68,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.3)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  logoutText: {
    color: '#ff4444',
    fontSize: 12,
    fontWeight: '800',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabButton: {
    borderBottomColor: colors.accent,
  },
  tabText: {
    color: colors.subtext,
    fontWeight: '700',
    fontSize: 13,
  },
  activeTabText: {
    color: colors.accent,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: colors.subtext,
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    width: (width - 52) / 2,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  statEmoji: {
    fontSize: 28,
    marginBottom: 8,
  },
  statVal: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
  },
  statLbl: {
    fontSize: 11,
    color: colors.subtext,
    marginTop: 4,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionHeaderContainer: {
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    paddingLeft: 10,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.accent,
    letterSpacing: 2,
  },
  systemStatusCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  statusActive: {
    color: '#00ff88',
    fontWeight: '800',
    fontSize: 13,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    color: colors.text,
    fontSize: 14,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  userCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  userMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: '800',
  },
  userInfoCol: {
    flex: 1,
  },
  userUsername: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  userEmail: {
    fontSize: 12,
    color: colors.subtext,
    marginTop: 2,
  },
  userDate: {
    fontSize: 10,
    color: colors.subtext,
    marginTop: 2,
  },
  userRatingBadge: {
    backgroundColor: 'rgba(0,229,255,0.08)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  userEloText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '900',
  },
  userStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 8,
    marginTop: 14,
  },
  userStatText: {
    fontSize: 11,
    color: colors.subtext,
  },
  userActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  editBtn: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  deleteUserBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  deleteUserText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
  },
  eloEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  eloInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 8,
    color: colors.text,
    fontSize: 13,
  },
  saveEloBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  saveEloText: {
    color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000' : '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  cancelEloBtn: {
    backgroundColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cancelEloText: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 12,
  },
  gameCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  gameHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  gameDateText: {
    fontSize: 11,
    color: colors.subtext,
    fontWeight: '600',
  },
  gameResultBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeWin: { backgroundColor: '#00ff8822', borderWidth: 1, borderColor: '#00ff8844' },
  badgeLoss: { backgroundColor: '#ff444422', borderWidth: 1, borderColor: '#ff444444' },
  badgeDraw: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  gameResultText: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.text,
  },
  gameMatchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  playerInfoBox: {
    width: '40%',
    alignItems: 'center',
  },
  matchPlayerName: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  matchPlayerElo: {
    fontSize: 10,
    color: colors.subtext,
    marginTop: 2,
  },
  vsText: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.accent,
  },
  gameDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 11,
    color: colors.subtext,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: colors.subtext,
    fontSize: 14,
    fontWeight: '600',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  bottomBtn: {
    alignItems: 'center',
  },
  bottomEmoji: {
    fontSize: 18,
  },
  bottomLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.subtext,
    marginTop: 2,
  },
});
