import Constants from 'expo-constants';

// Update SERVER_HOST to your machine's LAN IP when running on a physical device.
// For emulator/simulator use: 10.0.2.2 (Android) or localhost (iOS)
const SERVER_HOST = Constants.expoConfig?.extra?.serverHost ?? '192.168.1.11';
const SERVER_PORT = Constants.expoConfig?.extra?.serverPort ?? 5000;

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${SERVER_HOST}:${SERVER_PORT}/api`;
export const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL ? process.env.EXPO_PUBLIC_API_URL.replace(/\/api$/, '') : `http://${SERVER_HOST}:${SERVER_PORT}`;
