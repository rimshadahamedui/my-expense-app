import { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { lightColors, darkColors } from './colors';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [override, setOverride] = useState(null); // 'light' | 'dark' | null

  const isDark = (override ?? systemScheme) === 'dark';
  const colors = isDark ? darkColors : lightColors;

  const toggleTheme = () => {
    setOverride(isDark ? 'light' : 'dark');
  };

  const value = useMemo(
    () => ({ colors, isDark, toggleTheme, setOverride }),
    [colors, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
