import { View, Text, Image, StyleSheet } from 'react-native';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Image source={require('../assets/images/splash-icon.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.title}>Chess Game</Text>
      <Text style={styles.subtitle}>Master the Board</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 8,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#f0d9b5',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: '#b58863',
    letterSpacing: 1,
  },
});
