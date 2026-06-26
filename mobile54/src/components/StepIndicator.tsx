import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, shadows, spacing, typography } from '../theme';

type Props = {
  currentStep: number;
};

export function StepIndicator({ currentStep }: Props) {
  const { colors, t } = useAppSettings();
  const steps = [
    t('registration.account'),
    t('registration.vehicle'),
    t('registration.medical'),
    t('registration.contact'),
    t('registration.consent'),
  ];
  const progress = Math.round((currentStep / steps.length) * 100);
  const progressValue = useSharedValue(0);

  useEffect(() => {
    progressValue.value = withTiming(progress, { duration: 420 });
  }, [progress, progressValue]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressValue.value}%`,
  }));

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          shadowColor: colors.shadow,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t('registration.progress')}</Text>
        <Text style={[styles.percent, { color: colors.secondary }]}>{progress}%</Text>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: colors.blueSoft }]}>
        <Animated.View
          style={[styles.progressFill, { backgroundColor: colors.secondary }, progressStyle]}
        />
      </View>
      <View style={styles.steps}>
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const completed = stepNumber < currentStep;
          const active = stepNumber === currentStep;

          return (
            <View key={step} style={styles.step}>
              <View
                style={[
                  styles.circle,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                  },
                  completed && { borderColor: colors.success, backgroundColor: colors.success },
                  active && { borderColor: colors.secondary, backgroundColor: colors.secondary },
                ]}
              >
                {completed ? (
                  <Check size={14} color={colors.surface} strokeWidth={3} />
                ) : (
                  <Text
                    style={[styles.number, { color: active ? colors.surface : colors.muted }]}
                  >
                    {stepNumber}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.label,
                  {
                    color: completed ? colors.success : active ? colors.secondary : colors.muted,
                  },
                ]}
                numberOfLines={1}
              >
                {step}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    ...typography.label,
  },
  percent: {
    ...typography.label,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    borderRadius: radius.pill,
  },
  steps: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  step: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  circle: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  number: {
    ...typography.caption,
    fontWeight: '900',
  },
  label: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
});
