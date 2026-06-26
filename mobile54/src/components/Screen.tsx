import { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppSettings } from '../hooks/useAppSettings';
import { spacing } from '../theme';
import { AnimatedScreen } from './AnimatedScreen';

type Props = {
  children: ReactNode;
  scroll?: boolean;
};

export function Screen({ children, scroll = true }: Props) {
  const { colors } = useAppSettings();

  if (!scroll) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <AnimatedScreen style={styles.staticContent}>{children}</AnimatedScreen>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AnimatedScreen style={styles.animatedContent}>{children}</AnimatedScreen>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: spacing.xl,
  },
  staticContent: {
    flex: 1,
    padding: spacing.xl,
    gap: 18,
  },
  animatedContent: {
    flexGrow: 1,
    gap: 18,
  },
});
