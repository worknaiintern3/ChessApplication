import React, { Component, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.emoji}>⚠️</Text>
            <Text style={styles.title}>Something went wrong</Text>
            <Text style={styles.subtitle}>The app encountered an error</Text>
            
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>Error Details:</Text>
              <Text style={styles.errorText}>{this.state.error?.message || 'Unknown error'}</Text>
              <Text style={styles.errorStack}>{this.state.error?.stack?.substring(0, 500)}</Text>
            </View>

            <TouchableOpacity 
              style={styles.button}
              onPress={() => this.setState({ hasError: false, error: null })}
            >
              <Text style={styles.buttonText}>Try Again</Text>
            </TouchableOpacity>

            <Text style={styles.hint}>
              Common fixes:{'\n'}
              • Check your .env file has valid Firebase API key{'\n'}
              • Ensure backend is running on port 5000{'\n'}
              • Verify you're on the same WiFi network{'\n'}
              • Check EXPO_PUBLIC_API_URL in .env
            </Text>
          </ScrollView>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 24, paddingTop: 80, alignItems: 'center' },
  emoji: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#f8fafc', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#94a3b8', marginBottom: 24 },
  errorBox: { 
    backgroundColor: 'rgba(239,68,68,0.1)', 
    borderRadius: 12, 
    padding: 16, 
    width: '100%',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)'
  },
  errorTitle: { fontSize: 14, fontWeight: '700', color: '#ef4444', marginBottom: 8 },
  errorText: { fontSize: 13, color: '#fca5a5', marginBottom: 8 },
  errorStack: { fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' },
  button: { 
    backgroundColor: '#3b82f6', 
    borderRadius: 12, 
    paddingHorizontal: 32, 
    paddingVertical: 14,
    marginBottom: 24
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  hint: { 
    fontSize: 13, 
    color: '#64748b', 
    textAlign: 'left',
    lineHeight: 20,
    width: '100%'
  },
});
