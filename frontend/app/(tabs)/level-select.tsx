import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

const LEVELS = [
  { id: 1, label: 'LEVEL 1', title: 'Beginner',     desc: 'Random moves, perfect for first-timers', depth: 1, color: '#00ff88', icon: '🌱' },
  { id: 2, label: 'LEVEL 2', title: 'Easy',         desc: 'Basic strategy, captures when possible',  depth: 2, color: '#84cc16', icon: '🐣' },
  { id: 3, label: 'LEVEL 3', title: 'Intermediate', desc: 'Thinks 3 moves ahead',                    depth: 3, color: '#ffd700', icon: '⚔️' },
  { id: 4, label: 'LEVEL 4', title: 'Hard',         desc: 'Aggressive play with deep search',        depth: 4, color: '#ff8800', icon: '🔥' },
  { id: 5, label: 'LEVEL 5', title: 'Expert',       desc: 'Near-perfect play, very challenging',     depth: 5, color: '#ff4444', icon: '💀' },
];

export default function LevelSelectScreen() {
  const router = useRouter();
  const { appColors } = useBoardTheme();
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [hintsOn, setHintsOn] = useState(false);
  const [trialMode, setTrialMode] = useState(false);

  const handlePlay = () => {
    router.push({
      pathname: '/(tabs)/game',
      params: {
        level: selectedLevel,
        depth: LEVELS[selectedLevel - 1].depth,
        hints: hintsOn ? '1' : '0',
        trial: trialMode ? '1' : '0',
      },
    });
  };

  const selected = LEVELS[selectedLevel - 1];
  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)')}>
          <Text style={styles.back}>‹</Text>
        </TouchableOpacity>
        <View style={styles.logoRow}>
          <Text style={styles.logoIcon}>♛</Text>
          <Text style={styles.logoText}>OMENXIS</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionLabel}>BOT LEVEL</Text>

        {/* Level Cards */}
        <View style={styles.levels}>
          {LEVELS.map((lvl) => {
            const isSelected = selectedLevel === lvl.id;
            return (
              <TouchableOpacity
                key={lvl.id}
                style={[
                  styles.levelCard,
                  isSelected 
                    ? { borderColor: lvl.color, backgroundColor: `${lvl.color}15` } 
                    : { borderColor: appColors.border, backgroundColor: appColors.card }
                ]}
                onPress={() => setSelectedLevel(lvl.id)}
              >
                <Text style={styles.levelIcon}>{lvl.icon}</Text>
                <View style={styles.levelInfo}>
                  <Text style={styles.levelLabel}>{lvl.label}</Text>
                  <Text style={[styles.levelTitle, { color: isSelected ? lvl.color : appColors.text }]}>{lvl.title}</Text>
                  <Text style={styles.levelDesc}>{lvl.desc}</Text>
                </View>
                <View style={[styles.radio, isSelected ? { borderColor: lvl.color } : { borderColor: appColors.border }]}>
                  {isSelected && <View style={[styles.radioDot, { backgroundColor: lvl.color }]} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Options */}
        <Text style={styles.sectionLabel}>OPTIONS</Text>
        <View style={styles.optionsCard}>
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>💡 Hints</Text>
              <Text style={styles.optionDesc}>Show best move suggestions</Text>
            </View>
            <Switch
              value={hintsOn}
              onValueChange={setHintsOn}
              trackColor={{ false: appColors.border, true: appColors.accent }}
              thumbColor={hintsOn ? '#000' : '#4a5568'}
            />
          </View>
          <View style={styles.optionDivider} />
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>🎯 Trial Mode</Text>
              <Text style={styles.optionDesc}>Practice freely — not saved</Text>
            </View>
            <Switch
              value={trialMode}
              onValueChange={setTrialMode}
              trackColor={{ false: appColors.border, true: '#ffd700' }}
              thumbColor={trialMode ? '#000' : '#4a5568'}
            />
          </View>
        </View>

        {/* Play Button */}
        <TouchableOpacity
          style={[styles.playBtn, { backgroundColor: selected.color }]}
          onPress={handlePlay}
        >
          <Text style={styles.playBtnText}>
            ▶  Play as {selected.title}{trialMode ? ' (Trial)' : ''}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  back: { fontSize: 28, color: colors.accent, fontWeight: '300' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logoIcon: { fontSize: 18, color: colors.accent },
  logoText: { fontSize: 16, fontWeight: '900', color: colors.text, letterSpacing: 3 },
  content: { padding: 20, paddingBottom: 40 },
  sectionLabel: { fontSize: 11, color: colors.accent, fontWeight: '800', letterSpacing: 2, marginBottom: 12, marginTop: 8 },
  levels: { gap: 8, marginBottom: 28 },
  levelCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: 14, padding: 16, borderWidth: 1.5,
  },
  levelIcon: { fontSize: 26 },
  levelInfo: { flex: 1 },
  levelLabel: { fontSize: 10, color: colors.subtext, fontWeight: '700', letterSpacing: 1 },
  levelTitle: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  levelDesc: { fontSize: 11, color: colors.subtext, marginTop: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  optionsCard: {
    backgroundColor: colors.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 28,
  },
  optionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionInfo: { flex: 1, marginRight: 12 },
  optionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  optionDesc: { fontSize: 11, color: colors.subtext, marginTop: 2 },
  optionDivider: { height: 1, backgroundColor: colors.border, marginVertical: 14 },
  playBtn: { borderRadius: 14, padding: 18, alignItems: 'center' },
  playBtnText: { color: '#000000', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
});
