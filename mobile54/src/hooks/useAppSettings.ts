import { useContext } from 'react';

import { AppSettingsContext } from '../context/AppSettingsContext';

export function useAppSettings() {
  return useContext(AppSettingsContext);
}
