import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../constants/config';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authAPI = {
  register: (data: { username: string; email: string; password: string }) => api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: { avatar?: string; bio?: string; username?: string }) => api.put('/auth/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) => api.put('/auth/change-password', data),
  deleteAccount: () => api.delete('/auth/account'),
  getLeaderboard: () => api.get('/auth/leaderboard'),
  searchUsers: (q: string) => api.get(`/auth/search?q=${q}`),
  sendFriendRequest: (targetId: string) => api.post(`/auth/friend-request/${targetId}`),
  acceptFriendRequest: (requesterId: string) => api.post(`/auth/friend-accept/${requesterId}`),
  declineFriendRequest: (requesterId: string) => api.post(`/auth/friend-decline/${requesterId}`),
  removeFriend: (friendId: string) => api.delete(`/auth/friend/${friendId}`),
  updateFcmToken: (fcmToken: string) => api.put('/auth/fcm-token', { fcmToken }),
};

export const gameAPI = {
  saveGame: (data: {
    result: string; moves: number; duration: number; pgn: string;
    gameType?: string; level?: number; opponent?: string; opponentElo?: number;
  }) => api.post('/game/save', data),
  getHistory: () => api.get('/game/history'),
  getStats: () => api.get('/game/stats'),
  getReplay: (gameId: string) => api.get(`/game/replay/${gameId}`),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  getGames: () => api.get('/admin/games'),
  updateUser: (userId: string, data: { elo?: number; username?: string; email?: string }) => api.put(`/admin/users/${userId}`, data),
  deleteUser: (userId: string) => api.delete(`/admin/users/${userId}`),
};

export default api;
