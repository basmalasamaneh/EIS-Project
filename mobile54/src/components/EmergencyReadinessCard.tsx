import { CheckCircle2 } from 'lucide-react-native';
import { ReactNode, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, shadows, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';
import { StatusBadge } from './StatusBadge';

type ReadinessItem = {
  key: string;
  title: string;
  description: string;
  completed: boolean;
  icon: ReactNode;
  onPress: () => void;
};

type Props = {
  title: string;
  subtitle: string;
  percentage: number;
  items: ReadinessItem[];
};

export function EmergencyReadinessCard({ title, subtitle, percentage, items }: Props) {
  const { colors, isRTL, t } = useAppSettings();
  const progress = useSharedValue(0);
  const clamped = Math.max(0, Math.min(100, percentage));
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const rowDirection = isRTL ? 'row-reverse' : 'row';

  useEffect(() => {
    progress.value = withTiming(clamped / 100, { duration: 700 });
  }, [clamped, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          shadowColor: colors.shadow,
        },
      ]}
    >
      <View style={[styles.header, { flexDirection: rowDirection }]}>
        <View style={[styles.headerIcon, { backgroundColor: colors.successSoft }]}>
          <CheckCircle2 size={25} color={colors.success} strokeWidth={2.6} />
        </View>
        <View style={[styles.headerCopy, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
          <Text style={[styles.title, { color: colors.text, textAlign, writingDirection }]}>
            {title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.muted, textAlign, writingDirection }]}>
            {subtitle}
          </Text>
        </View>
        <View style={[styles.percentBox, { backgroundColor: colors.blueSoft }]}>
          <Text style={[styles.percentText, { color: colors.secondary }]}>{clamped}%</Text>
        </View>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: colors.background }]}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              backgroundColor: clamped === 100 ? colors.success : colors.secondary,
              transformOrigin: isRTL ? 'right' : 'left',
            },
            progressStyle,
          ]}
        />
      </View>

      <View style={styles.items}>
        {items.map((item) => (
          <PressableScale key={item.key} onPress={item.onPress} accessibilityLabel={item.title}>
            <View
              style={[
                styles.item,
                {
                  backgroundColor: item.completed ? colors.successSoft : colors.warningSoft,
                  borderColor: item.completed ? colors.success : colors.warning,
                  flexDirection: rowDirection,
                },
              ]}
            >
              <View style={[styles.itemIcon, { backgroundColor: colors.card }]}>{item.icon}</View>
              <View style={[styles.itemCopy, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.itemTitle, { color: colors.text, textAlign, writingDirection }]}>
                  {item.title}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.itemDescription, { color: colors.muted, textAlign, writingDirection }]}
                >
                  {item.description}
                </Text>
              </View>
              <StatusBadge
                compact
                label={item.completed ? t('common.completed') : t('common.needsCompletion')}
                variant={item.completed ? 'success' : 'warning'}
              />
            </View>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.lg,
    ...shadows.md,
  },
  header: {
    alignItems: 'center',
    gap: spacing.md,
  },
  headerIcon: {
    width: 50,
    height: 50,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.h3,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
  },
  percentBox: {
    minWidth: 62,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  percentText: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
  },
  progressTrack: {
    height: 10,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: 10,
    borderRadius: radius.pill,
  },
  items: {
    gap: spacing.sm,
  },
  item: {
    minHeight: 78,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCopy: {
    flex: 1,
    gap: spacing.xxs,
  },
  itemTitle: {
    ...typography.label,
    fontSize: 14,
  },
  itemDescription: {
    ...typography.caption,
    fontSize: 12,
  },
});
