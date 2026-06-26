import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';
import { StatusBadge } from './StatusBadge';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

type Props = {
  icon: ReactNode;
  title: string;
  value?: string;
  description?: string;
  badgeLabel?: string;
  badgeVariant?: BadgeVariant;
  accentColor?: string;
  accentBackground?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function InteractiveInfoRow({
  icon,
  title,
  value,
  description,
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
  const displayValue = value?.trim() ? value : t('common.notAdded');

  const content = (
    <View
      style={[
        styles.row,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          shadowColor: colors.shadow,
          flexDirection: rowDirection,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: accentBackground ?? colors.blueSoft,
          },
        ]}
      >
        {icon}
      </View>

      <View style={[styles.copy, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
        <View style={[styles.titleLine, { flexDirection: rowDirection }]}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: colors.text,
                textAlign,
                writingDirection,
              },
            ]}
          >
            {title}
          </Text>
          {badgeLabel ? (
            <StatusBadge compact label={badgeLabel} variant={badgeVariant} />
          ) : null}
        </View>
        <Text
          numberOfLines={2}
          style={[
            styles.value,
            {
              color: accentColor ?? colors.text,
              textAlign,
              writingDirection,
            },
          ]}
        >
          {displayValue}
        </Text>
        {description ? (
          <Text
            numberOfLines={2}
            style={[
              styles.description,
              {
                color: colors.muted,
                textAlign,
                writingDirection,
              },
            ]}
          >
            {description}
          </Text>
        ) : null}
      </View>

      {onPress ? (
        <View style={[styles.chevronBox, { backgroundColor: colors.background }]}>
          <Chevron size={18} color={colors.muted} strokeWidth={2.5} />
        </View>
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <PressableScale onPress={onPress} accessibilityLabel={title} style={styles.pressable}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: radius.lg,
  },
  row: {
    minHeight: 82,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: spacing.xxs,
  },
  titleLine: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    ...typography.caption,
    fontSize: 13,
  },
  value: {
    ...typography.label,
    fontSize: 16,
  },
  description: {
    ...typography.caption,
    fontSize: 12,
  },
  chevronBox: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
