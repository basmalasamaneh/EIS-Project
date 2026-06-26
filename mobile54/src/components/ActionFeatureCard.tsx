import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, shadows, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';
import { StatusBadge } from './StatusBadge';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

type Props = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  badgeLabel?: string;
  badgeVariant?: BadgeVariant;
  accentColor?: string;
  accentBackground?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ActionFeatureCard({
  icon,
  title,
  subtitle,
  badgeLabel,
  badgeVariant = 'neutral',
  accentColor,
  accentBackground,
  onPress,
  style,
}: Props) {
  const { colors, isRTL, t } = useAppSettings();
  const Chevron = isRTL ? ChevronLeft : ChevronRight;
  const rowDirection = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const tone = accentColor ?? colors.secondary;

  return (
    <PressableScale onPress={onPress} accessibilityLabel={title} style={[styles.pressable, style]}>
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
        <View
          style={[
            styles.accentBar,
            {
              backgroundColor: tone,
              left: isRTL ? undefined : 0,
              right: isRTL ? 0 : undefined,
            },
          ]}
        />
        <View style={[styles.header, { flexDirection: rowDirection }]}>
          <View style={[styles.iconBox, { backgroundColor: accentBackground ?? colors.blueSoft }]}>
            {icon}
          </View>
          <View style={[styles.copy, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <View style={[styles.titleLine, { flexDirection: rowDirection }]}>
              <Text
                numberOfLines={2}
                style={[styles.title, { color: colors.text, textAlign, writingDirection }]}
              >
                {title}
              </Text>
              {badgeLabel ? <StatusBadge compact label={badgeLabel} variant={badgeVariant} /> : null}
            </View>
            <Text
              numberOfLines={2}
              style={[styles.subtitle, { color: colors.muted, textAlign, writingDirection }]}
            >
              {subtitle}
            </Text>
          </View>
          <View style={[styles.chevronBox, { backgroundColor: colors.background }]}>
            <Chevron size={18} color={tone} strokeWidth={2.6} />
          </View>
        </View>
        <Text
          numberOfLines={1}
          style={[styles.actionHint, { color: tone, textAlign, writingDirection }]}
        >
          {t('home.tapForDetails')}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: radius.xl,
  },
  card: {
    minHeight: 116,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    overflow: 'hidden',
    gap: spacing.md,
    ...shadows.sm,
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 5,
  },
  header: {
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 50,
    height: 50,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
  },
  titleLine: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    ...typography.label,
    fontSize: 16,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
  },
  chevronBox: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionHint: {
    ...typography.caption,
    fontSize: 12,
    fontWeight: '900',
  },
});
