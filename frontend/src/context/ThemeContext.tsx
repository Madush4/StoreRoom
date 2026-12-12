import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
const Ctx = createContext<{ theme: Theme; toggle: () => void } | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);
  return <Ctx.Provider value={{ theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }}>{children}</Ctx.Provider>;
}

export const useTheme = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTheme must be used inside ThemeProvider');
  return c;
};

// Charts draw with SVG attributes, so they need real hex values (same palette as index.css).
export const chartColors = (t: Theme) =>
  t === 'dark'
    ? { primary: '#6FB08A', warn: '#E2A84B', danger: '#E27866', grid: '#2F332C', text: '#9A9C92', surface: '#1C1F1B', ink: '#ECEAE4',
        cats: ['#6FB08A', '#E0B058', '#E28C6C', '#5EB6B0', '#98AABA', '#C4A486'] }
    : { primary: '#2F5D46', warn: '#925A08', danger: '#B4412F', grid: '#E2DED5', text: '#6B6D64', surface: '#FCFBF9', ink: '#1F211D',
        cats: ['#2F5D46', '#926412', '#AE5434', '#246B67', '#526270', '#7D5F46'] };
