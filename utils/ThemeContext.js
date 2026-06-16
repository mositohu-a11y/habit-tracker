import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { PURPLE, PURPLE_MID } from './theme';

const light = {
  bg: '#F7F6FB',
  card: '#FFFFFF',
  header: PURPLE,
  headerText: '#FFFFFF',
  headerSubText: 'rgba(255,255,255,0.65)',
  text: '#1A1A2E',
  textMuted: '#9090A0',
  border: '#F0F0F5',
  inputBg: '#F7F6FB',
  tabBar: '#FFFFFF',
  tabBarBorder: '#F0F0F5',
  safe: PURPLE,
  statusBar: 'light',
  progressTrack: 'rgba(255,255,255,0.25)',
  challengeTag: 'rgba(255,255,255,0.2)',
  isDark: false,
};

const dark = {
  bg: '#000000',
  card: '#1C1C1E',
  header: '#000000',
  headerText: '#FFFFFF',
  headerSubText: 'rgba(255,255,255,0.5)',
  text: '#FFFFFF',
  textMuted: '#8E8E93',
  border: '#2C2C2E',
  inputBg: '#2C2C2E',
  tabBar: '#1C1C1E',
  tabBarBorder: '#2C2C2E',
  safe: '#000000',
  statusBar: 'light',
  progressTrack: 'rgba(255,255,255,0.15)',
  challengeTag: 'rgba(255,255,255,0.12)',
  isDark: true,
};

const ThemeContext = createContext(light);

export function ThemeProvider({ children }) {
  const scheme = useColorScheme();
  const t = scheme === 'dark' ? dark : light;
  return <ThemeContext.Provider value={t}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
