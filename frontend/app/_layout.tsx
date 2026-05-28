import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider, useBoardTheme } from '../context/ThemeContext';

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const { appColors } = useBoardTheme();
  const router = useRouter();
  const segments = useSegments();
  const [showSplash, setShowSplash] = useState(true);
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('onboarded')
      .then(val => setOnboarded(!!val))
      .catch(err => setError(`Storage error: ${err.message}`));
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  // Re-sync onboarded state whenever the route changes to prevent out-of-sync redirect loops
  useEffect(() => {
    AsyncStorage.getItem('onboarded')
      .then(val => {
        if (val !== null) setOnboarded(!!val);
      })
      .catch(() => {});
  }, [segments]);

  useEffect(() => {
    if (showSplash || loading || onboarded === null) return;
    const timer = setTimeout(() => {
      try {
        const inAuthGroup = segments[0] === '(auth)';
        const inTabsGroup = segments[0] === '(tabs)';

        if (!onboarded) {
          if (segments[0] !== 'onboarding') {
            router.replace('/onboarding');
          }
          return;
        }

        if (user) {
          if (user.role === 'admin') {
            if (segments[0] !== 'admin') {
              router.replace('/admin');
            }
          } else {
            if (!inTabsGroup) {
              router.replace('/(tabs)');
            }
          }
        } else {
          if (!inAuthGroup) {
            router.replace('/(auth)/login');
          }
        }
      } catch (err: any) {
        setError(`Navigation error: ${err.message}`);
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [user, loading, showSplash, onboarded, segments]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>⚠️ Error</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => { setError(null); router.replace('/splash'); }}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={appColors.statusBar as 'light' | 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="splash" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="admin" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <RootLayoutNav />
      </ThemeProvider>
    </AuthProvider>
  );
}

export const unstable_settings = {
  initialRouteName: 'splash',
};

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ef4444',
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryBtn: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  retryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
