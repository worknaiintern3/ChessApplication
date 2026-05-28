import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'omenxis',  name: 'Omenxis',  light: '#d6e8f0', dark: '#1a2744' },
  { id: 'classic',  name: 'Classic',  light: '#f0d9b5', dark: '#b58863' },
  { id: 'ocean',    name: 'Ocean',    light: '#dee3e6', dark: '#8ca2ad' },
  { id: 'forest',   name: 'Forest',   light: '#ffffdd', dark: '#86a666' },
  { id: 'neon',     name: 'Neon',     light: '#1a1a2e', dark: '#16213e' },
  { id: 'purple',   name: 'Purple',   light: '#f0e6ff', dark: '#7c3aed' },
  { id: 'midnight', name: 'Midnight', light: '#2d3561', dark: '#1a1a2e' },
];

export const PIECE_SETS = [
  { id: 'unicode', name: 'Unicode (Default)' },
  { id: 'letters', name: 'Letters' },
];

export interface AppThemeColors {
  background: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  accent: string;
  statusBar: string;
}

export const APP_THEMES: Record<'light' | 'dark', AppThemeColors> = {
  dark: {
    background: '#000000',
    card: '#0d1117',
    text: '#ffffff',
    subtext: '#94a3b8',
    border: '#1a2744',
    accent: '#00d4ff',
    statusBar: 'light',
  },
  light: {
    background: '#f8fafc',
    card: '#ffffff',
    text: '#0f172a',
    subtext: '#64748b',
    border: '#cbd5e1',
    accent: '#3b82f6',
    statusBar: 'dark',
  },
};

interface ThemeContextType {
  boardTheme: BoardTheme;
  pieceSet: string;
  appTheme: 'light' | 'dark';
  appColors: AppThemeColors;
  setBoardTheme: (theme: BoardTheme) => void;
  setPieceSet: (set: string) => void;
  setAppTheme: (theme: 'light' | 'dark') => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [boardTheme, setBoardThemeState] = useState<BoardTheme>(BOARD_THEMES[0]); // Omenxis default
  const [pieceSet, setPieceSetState] = useState('unicode');
  const [appTheme, setAppThemeState] = useState<'light' | 'dark'>('dark'); // dark default

  useEffect(() => {
    AsyncStorage.multiGet(['boardTheme', 'pieceSet', 'appTheme']).then(([themeItem, pieceItem, appThemeItem]) => {
      if (themeItem[1]) {
        const found = BOARD_THEMES.find(t => t.id === themeItem[1]);
        if (found) setBoardThemeState(found);
      }
      if (pieceItem[1]) setPieceSetState(pieceItem[1]);
      if (appThemeItem[1] === 'light' || appThemeItem[1] === 'dark') {
        setAppThemeState(appThemeItem[1]);
      }
    });
  }, []);

  const setBoardTheme = (theme: BoardTheme) => {
    setBoardThemeState(theme);
    AsyncStorage.setItem('boardTheme', theme.id);
  };

  const setPieceSet = (set: string) => {
    setPieceSetState(set);
    AsyncStorage.setItem('pieceSet', set);
  };

  const setAppTheme = (theme: 'light' | 'dark') => {
    setAppThemeState(theme);
    AsyncStorage.setItem('appTheme', theme);
  };

  const appColors = APP_THEMES[appTheme];

  return (
    <ThemeContext.Provider value={{ boardTheme, pieceSet, appTheme, appColors, setBoardTheme, setPieceSet, setAppTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useBoardTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useBoardTheme must be used within ThemeProvider');
  return ctx;
};
