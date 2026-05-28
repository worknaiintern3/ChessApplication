import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import axios from 'axios';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';
import { validateEmail, validatePassword } from '../../utils/validation';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { appTheme, appColors, setAppTheme } = useBoardTheme();
  const router = useRouter();

  const handleLogin = async () => {
    const emailErr = validateEmail(email);
    if (emailErr) return Alert.alert('Error', emailErr);
    const pwErr = validatePassword(password);
    if (pwErr) return Alert.alert('Error', pwErr);
    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      if (loggedUser?.role === 'admin') {
        router.replace('/admin');
      } else {
        router.replace('/(tabs)');
      }
    } catch (err: any) {
      const msg = axios.isAxiosError(err)
        ? (err.response?.data?.message ?? 'Cannot reach server. Check your connection.')
        : 'Invalid credentials';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const styles = getStyles(appColors);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top theme toggle */}
      <View style={styles.themeToggleContainer}>
        <TouchableOpacity style={styles.themeToggleBtn} onPress={() => setAppTheme(appTheme === 'dark' ? 'light' : 'dark')}>
          <Text style={styles.themeToggleText}>{appTheme === 'dark' ? '☀️ Light' : '🌙 Dark'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.logoRow}>
        <Text style={styles.logoIcon}>♛</Text>
        <Text style={styles.logoText}>OMENXIS</Text>
      </View>
      <Text style={styles.tagline}>Welcome back, Champion</Text>

      <View style={styles.card}>
        <Text style={styles.cardHeader}>Sign In</Text>
        <TextInput
          style={styles.input}
          placeholder="Email Address"
          placeholderTextColor={appColors.subtext}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={appColors.subtext}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color={appColors.background === '#000000' || appColors.background === '#0f172a' ? '#000' : '#fff'} /> : <Text style={styles.buttonText}>LOGIN</Text>}
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.registerBtn} onPress={() => router.push('/(auth)/register')}>
          <Text style={styles.registerText}>Create Account</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  themeToggleContainer: {
    position: 'absolute',
    top: 50,
    right: 24,
  },
  themeToggleBtn: {
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  themeToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  logoIcon: {
    fontSize: 36,
    color: colors.accent,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 4,
  },
  tagline: {
    fontSize: 13,
    color: colors.subtext,
    letterSpacing: 2,
    marginBottom: 32,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  cardHeader: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    color: colors.text,
    fontSize: 15,
    marginBottom: 14,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  buttonText: {
    color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000000' : '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.subtext,
    fontSize: 12,
    fontWeight: '600',
  },
  registerBtn: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  registerText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
