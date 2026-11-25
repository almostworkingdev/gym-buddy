import { createContext, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { darkTheme, lightTheme, type Theme, type ThemeMode } from './theme';

const Ctx = createContext<Theme>(darkTheme);

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const system = useColorScheme();
  const dark = mode === 'dark' || (mode === 'system' && system !== 'light');
  return <Ctx.Provider value={dark ? darkTheme : lightTheme}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
