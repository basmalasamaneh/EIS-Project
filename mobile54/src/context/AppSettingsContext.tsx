import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { I18nManager } from 'react-native';

import { translate } from '../i18n';
import { AppColors, AppLanguage, AppThemeMode, getThemeColors } from '../theme';

const LANGUAGE_KEY = 'appLanguage';
const THEME_KEY = 'appThemeMode';

type LanguageChangeResult = {
  requiresRestart: boolean;
};

type AppSettingsContextValue = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<LanguageChangeResult>;
  themeMode: AppThemeMode;
  setThemeMode: (themeMode: AppThemeMode) => Promise<void>;
  t: (key: string) => string;
  isRTL: boolean;
  colors: AppColors;
  ready: boolean;
};

const defaultLanguage: AppLanguage = 'ar';
const defaultThemeMode: AppThemeMode = 'light';

export const AppSettingsContext = createContext<AppSettingsContextValue>({
  language: defaultLanguage,
  setLanguage: async () => ({ requiresRestart: false }),
  themeMode: defaultThemeMode,
  setThemeMode: async () => undefined,
  t: (key) => translate(defaultLanguage, key),
  isRTL: true,
  colors: getThemeColors(defaultThemeMode),
  ready: false,
});

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<AppLanguage>(defaultLanguage);
  const [themeMode, updateThemeMode] = useState<AppThemeMode>(defaultThemeMode);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      try {
        const [storedLanguage, storedTheme] = await Promise.all([
          AsyncStorage.getItem(LANGUAGE_KEY),
          AsyncStorage.getItem(THEME_KEY),
        ]);

        if (!mounted) return;

        if (storedLanguage === 'ar' || storedLanguage === 'en') {
          updateLanguage(storedLanguage);
          I18nManager.allowRTL(storedLanguage === 'ar');
          I18nManager.forceRTL(storedLanguage === 'ar');
        }

        if (storedTheme === 'light' || storedTheme === 'dark') {
          updateThemeMode(storedTheme);
        }
      } finally {
        if (mounted) {
          setReady(true);
        }
      }
    }

    loadSettings();

    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (nextLanguage: AppLanguage) => {
    const nextRTL = nextLanguage === 'ar';
    const requiresRestart = I18nManager.isRTL !== nextRTL;

    await AsyncStorage.setItem(LANGUAGE_KEY, nextLanguage);
    I18nManager.allowRTL(nextRTL);
    I18nManager.forceRTL(nextRTL);
    updateLanguage(nextLanguage);

    return { requiresRestart };
  }, []);

  const setThemeMode = useCallback(async (nextThemeMode: AppThemeMode) => {
    await AsyncStorage.setItem(THEME_KEY, nextThemeMode);
    updateThemeMode(nextThemeMode);
  }, []);

  const colors = useMemo(() => getThemeColors(themeMode), [themeMode]);
  const isRTL = language === 'ar';
  const t = useCallback((key: string) => translate(language, key), [language]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      themeMode,
      setThemeMode,
      t,
      isRTL,
      colors,
      ready,
    }),
    [colors, isRTL, language, ready, setLanguage, setThemeMode, t, themeMode]
  );

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}
