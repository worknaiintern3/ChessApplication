import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useBoardTheme, AppThemeColors } from '../context/ThemeContext';

const { width } = Dimensions.get('window');

const SLIDES = [
  { icon: '♟', title: 'Welcome to Omenxis', desc: 'Play chess against AI or challenge real players online in real-time.' },
  { icon: '🤖', title: 'Play vs Computer', desc: 'Choose from 5 difficulty levels — from Beginner to Expert. Use hints and undo moves.' },
  { icon: '👥', title: 'Multiplayer Arena', desc: 'Quick match, private rooms, live chat, ELO ratings, and competitive leaderboards.' },
  { icon: '🏆', title: 'Get Ready to Play', desc: 'Track stats, customize boards, build your friend list, and conquer the rankings!' },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const { appColors } = useBoardTheme();
  const router = useRouter();

  const finish = async () => {
    await AsyncStorage.setItem('onboarded', '1');
    router.replace('/(auth)/login');
  };

  const next = () => {
    if (step < SLIDES.length - 1) setStep(step + 1);
    else finish();
  };

  const slide = SLIDES[step];
  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      <View style={styles.slide}>
        <Text style={styles.icon}>{slide.icon}</Text>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.desc}>{slide.desc}</Text>
      </View>

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
        ))}
      </View>

      <TouchableOpacity style={styles.btn} onPress={next}>
        <Text style={styles.btnText}>{step < SLIDES.length - 1 ? 'Next →' : "Let's Play! 🎮"}</Text>
      </TouchableOpacity>

      {step < SLIDES.length - 1 && (
        <TouchableOpacity onPress={finish}>
          <Text style={styles.skip}>Skip</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 32 },
  slide: { alignItems: 'center', marginBottom: 48 },
  icon: { fontSize: 80, marginBottom: 24, color: colors.accent },
  title: { fontSize: 26, fontWeight: '900', color: colors.text, textAlign: 'center', marginBottom: 16, letterSpacing: 1 },
  desc: { fontSize: 16, color: colors.subtext, textAlign: 'center', lineHeight: 24 },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 40 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.accent, width: 24 },
  btn: { backgroundColor: colors.accent, borderRadius: 14, paddingHorizontal: 40, paddingVertical: 16, marginBottom: 16 },
  btnText: { color: colors.background === '#000000' || colors.background === '#0f172a' ? '#000000' : '#ffffff', fontSize: 17, fontWeight: '900', letterSpacing: 1 },
  skip: { color: colors.subtext, fontSize: 15 },
});
