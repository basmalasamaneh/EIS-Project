import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppButton } from '../components/AppButton';
import { ProfileCompletionCard } from '../components/ProfileCompletionCard';
import { Screen } from '../components/Screen';
import { colors, radius, spacing, typography } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileCompleted'>;

const completedItems = [
  'Driver Information Completed',
  'Vehicle Registered',
  'Medical Profile Completed',
  'Emergency Contact Added',
  'Privacy Consent Accepted',
];

export function ProfileCompletedScreen({ navigation }: Props) {
  const scale = useSharedValue(0.72);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 10, stiffness: 130 });
    opacity.value = withDelay(120, withTiming(1, { duration: 360 }));
  }, [opacity, scale]);

  const successStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={[styles.dot, styles.dotOne]} />
        <View style={[styles.dot, styles.dotTwo]} />
        <View style={[styles.dot, styles.dotThree]} />
        <Animated.View style={[styles.successIcon, successStyle]}>
          <CheckCircle2 size={64} color={colors.success} strokeWidth={2.3} />
        </Animated.View>
        <Text style={styles.title}>EIS Profile Completed</Text>
        <Text style={styles.subtitle}>Your emergency profile is now ready.</Text>
      </View>

      {completedItems.map((item) => (
        <ProfileCompletionCard key={item} title={item} />
      ))}

      <AppButton
        title="Go to Dashboard"
        icon={<ShieldCheck size={19} color={colors.surface} strokeWidth={2.5} />}
        onPress={() => navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    minHeight: 250,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    overflow: 'hidden',
  },
  successIcon: {
    width: 104,
    height: 104,
    borderRadius: radius.xxl,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    ...typography.h2,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.muted,
    ...typography.body,
    textAlign: 'center',
  },
  dot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.teal,
    opacity: 0.35,
  },
  dotOne: {
    top: 28,
    left: 36,
  },
  dotTwo: {
    right: 42,
    top: 58,
    backgroundColor: colors.success,
  },
  dotThree: {
    bottom: 42,
    left: 74,
    backgroundColor: colors.secondary,
  },
});
