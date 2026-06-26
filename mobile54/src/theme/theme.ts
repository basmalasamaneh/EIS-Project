import { darkColors } from './darkColors';
import { lightColors } from './lightColors';

export type AppLanguage = 'ar' | 'en';
export type AppThemeMode = 'light' | 'dark';
export type AppColors = typeof lightColors;

export function getThemeColors(themeMode: AppThemeMode): AppColors {
  return themeMode === 'dark' ? darkColors : lightColors;
}
