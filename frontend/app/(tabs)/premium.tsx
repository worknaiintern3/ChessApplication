import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useBoardTheme, AppThemeColors } from '../../context/ThemeContext';

const PLANS = {
  monthly: [
    {
      id: 'silver',
      label: 'SILVER',
      price: '₹39/mo',
      labelColor: '#a0aec0',
      labelBg: '#2d3748',
      borderColor: '#2d3748',
      btnBg: 'transparent',
      btnBorder: '#3b82f6',
      btnText: 'Choose Silver',
      btnTextColor: '#ffffff',
      features: [
        '5 Advanced Hints / Game',
        'Silver Board Knight Skin',
        'Ad-Free Experience',
        'Basic Tactical Analysis',
      ],
      highlight: false,
    },
    {
      id: 'gold',
      label: 'GOLD',
      price: '₹89/mo',
      labelColor: '#f6ad55',
      labelBg: '#744210',
      borderColor: '#3b82f6',
      btnBg: '#3b82f6',
      btnBorder: '#3b82f6',
      btnText: 'Get Gold',
      btnTextColor: '#ffffff',
      features: [
        '15 Master Hints / Game',
        'Royal Gold Board Skin',
        'Priority Matchmaking',
        'Deep Engine Analysis',
      ],
      highlight: true,
    },
    {
      id: 'diamond',
      label: 'DIAMOND',
      price: '₹199/mo',
      labelColor: '#76e4f7',
      labelBg: '#1a365d',
      borderColor: '#2d3748',
      btnBg: '#3b82f6',
      btnBorder: '#3b82f6',
      btnText: 'Go Diamond',
      btnTextColor: '#ffffff',
      features: [
        '20 Premium Hints / Game',
        'Mythic Crystal Board',
        'First Priority Matchmaking',
        '1-on-1 Grandmaster AI',
      ],
      highlight: false,
    },
  ],
  yearly: [
    {
      id: 'silver',
      label: 'SILVER',
      price: '₹29/mo',
      labelColor: '#a0aec0',
      labelBg: '#2d3748',
      borderColor: '#2d3748',
      btnBg: 'transparent',
      btnBorder: '#3b82f6',
      btnText: 'Choose Silver',
      btnTextColor: '#ffffff',
      features: [
        '5 Advanced Hints / Game',
        'Silver Board Knight Skin',
        'Ad-Free Experience',
        'Basic Tactical Analysis',
      ],
      highlight: false,
    },
    {
      id: 'gold',
      label: 'GOLD',
      price: '₹69/mo',
      labelColor: '#f6ad55',
      labelBg: '#744210',
      borderColor: '#3b82f6',
      btnBg: '#3b82f6',
      btnBorder: '#3b82f6',
      btnText: 'Get Gold',
      btnTextColor: '#ffffff',
      features: [
        '15 Master Hints / Game',
        'Royal Gold Board Skin',
        'Priority Matchmaking',
        'Deep Engine Analysis',
      ],
      highlight: true,
    },
    {
      id: 'diamond',
      label: 'DIAMOND',
      price: '₹149/mo',
      labelColor: '#76e4f7',
      labelBg: '#1a365d',
      borderColor: '#2d3748',
      btnBg: '#3b82f6',
      btnBorder: '#3b82f6',
      btnText: 'Go Diamond',
      btnTextColor: '#ffffff',
      features: [
        '20 Premium Hints / Game',
        'Mythic Crystal Board',
        'First Priority Matchmaking',
        '1-on-1 Grandmaster AI',
      ],
      highlight: false,
    },
  ],
};

export default function PremiumScreen() {
  const router = useRouter();
  const { appColors } = useBoardTheme();
  const [yearly, setYearly] = useState(false);

  const plans = yearly ? PLANS.yearly : PLANS.monthly;

  const handleSelect = (plan: string) => {
    Alert.alert(
      'Coming Soon',
      `${plan} plan payment integration coming soon!`,
      [{ text: 'OK' }]
    );
  };

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Title */}
        <Text style={styles.title}>Elite Memberships</Text>
        <Text style={styles.subtitle}>Unlock the true potential of your OMENXIS experience</Text>

        {/* Toggle */}
        <View style={styles.toggleRow}>
          <Text style={[styles.toggleLabel, !yearly && styles.toggleActive]}>Monthly</Text>
          <Switch
            value={yearly}
            onValueChange={setYearly}
            trackColor={{ false: appColors.accent, true: appColors.accent }}
            thumbColor="#ffffff"
            style={styles.switch}
          />
          <Text style={[styles.toggleLabel, yearly && styles.toggleActive]}>
            Yearly (Offer 🔥)
          </Text>
        </View>

        {/* Plan Cards */}
        <View style={styles.cardsContainer}>
          {plans.map((plan) => (
            <View
              key={plan.id}
              style={[
                styles.card,
                { borderColor: plan.highlight ? appColors.accent : colorsToBorder(appColors) },
                plan.highlight && styles.highlightCard,
              ]}
            >
              {/* Plan Label */}
              <View style={[styles.labelBadge, { backgroundColor: plan.labelBg }]}>
                <Text style={[styles.labelText, { color: plan.labelColor }]}>{plan.label}</Text>
              </View>

              {/* Price */}
              <Text style={styles.price}>{plan.price}</Text>

              {/* Features */}
              <View style={styles.features}>
                {plan.features.map((f, i) => (
                  <View key={i} style={styles.featureRow}>
                    <Text style={styles.checkIcon}>✅</Text>
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>

              {/* Button */}
              <TouchableOpacity
                style={[
                  styles.planBtn,
                  {
                    backgroundColor: plan.btnBg === '#3b82f6' ? appColors.accent : plan.btnBg,
                    borderColor: plan.btnBorder === '#3b82f6' ? appColors.accent : plan.btnBorder,
                  },
                ]}
                onPress={() => handleSelect(plan.label)}
              >
                <Text style={[styles.planBtnText, { color: plan.btnTextColor }]}>
                  {plan.btnText}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const colorsToBorder = (colors: AppThemeColors) => colors.border;

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 8,
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.card,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  closeText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingBottom: 100 },
  title: {
    fontSize: 30, fontWeight: '900', color: colors.accent,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14, color: colors.subtext, marginBottom: 28,
  },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 12, marginBottom: 32,
  },
  toggleLabel: { fontSize: 15, color: colors.subtext, fontWeight: '600' },
  toggleActive: { color: colors.accent },
  switch: { transform: [{ scaleX: 0.9 }, { scaleY: 0.9 }] },
  cardsContainer: { gap: 16 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20, borderWidth: 1.5,
    padding: 24,
  },
  highlightCard: {
    borderWidth: 2,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  labelBadge: {
    alignSelf: 'center',
    borderRadius: 20, paddingHorizontal: 20, paddingVertical: 6,
    marginBottom: 20,
  },
  labelText: { fontSize: 13, fontWeight: '800', letterSpacing: 2 },
  price: {
    fontSize: 32, fontWeight: '900', color: colors.text,
    textAlign: 'center', marginBottom: 24,
  },
  features: { gap: 12, marginBottom: 28 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkIcon: { fontSize: 14 },
  featureText: { fontSize: 14, color: colors.text, fontWeight: '500' },
  planBtn: {
    borderRadius: 12, borderWidth: 1.5,
    padding: 16, alignItems: 'center',
  },
  planBtnText: { fontSize: 16, fontWeight: '800' },
});
