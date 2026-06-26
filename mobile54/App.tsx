import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppSettingsProvider } from './src/context/AppSettingsContext';
import { useAppSettings } from './src/hooks/useAppSettings';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppSettingsProvider>
        <AppShell />
      </AppSettingsProvider>
    </SafeAreaProvider>
  );
}

function AppShell() {
  const { colors, ready, themeMode } = useAppSettings();

  if (!ready) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <StatusBar
          style={themeMode === 'dark' ? 'light' : 'dark'}
          backgroundColor={colors.background}
        />
        <ActivityIndicator color={colors.secondary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar
        style={themeMode === 'dark' ? 'light' : 'dark'}
        backgroundColor={colors.background}
      />
      <AppNavigator />
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
