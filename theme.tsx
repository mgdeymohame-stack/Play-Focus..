import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export interface Theme {
  bg_color: string;
  accent_color: string;
  text_color: string;
  hero_image: string | null;
  logo_url: string | null;
  app_title: string;
  button_style: 'rounded' | 'pill' | 'flat';
  font_family: string;
}

export const DEFAULT_THEME: Theme = {
  bg_color: '#0a0118',
  accent_color: '#d946ef',
  text_color: '#f5f3ff',
  hero_image: null,
  logo_url: null,
  app_title: 'Play Focus',
  button_style: 'rounded',
  font_family: 'Cairo',
};

const ThemeContext = createContext<{ theme: Theme; reload: () => void }>({
  theme: DEFAULT_THEME,
  reload: () => undefined,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);

  const reload = useCallback(() => {
    supabase
      .from('app_theme')
      .select('*')
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data }) => {
        if (data) setTheme({ ...DEFAULT_THEME, ...data });
      });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // طبّق الثيم على مستوى الجذر عبر متغيرات CSS
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--app-bg', theme.bg_color);
    root.style.setProperty('--app-accent', theme.accent_color);
    root.style.setProperty('--app-text', theme.text_color);
    root.style.setProperty('--app-font', `'${theme.font_family}', system-ui, sans-serif`);
    document.body.style.background = theme.bg_color;
    document.body.style.color = theme.text_color;
    document.body.style.fontFamily = `'${theme.font_family}', system-ui, sans-serif`;
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, reload }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
