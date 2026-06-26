import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';
import { StatusBadge } from './StatusBadge';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

type Props = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  value?: string;
  badgeLabel?: string;
  badgeVariant?: BadgeVariant;
  danger?: boolean;
  loading?: boolean;
  onPress?: () => void;
};

export function SettingsItem({
  icon,
  title,
  subtitle,
  value,
  badgeLabel,
  badgeVariant = 'neutral',
  danger,
  loading,
  onPress,
}: Props) {
  const { colors, isRTL } = useAppSettings();
  const Chevron = isRTL ? ChevronLeft : ChevronRight;
  const rowDirection = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const tone = danger ? colors.emergency : colors.secondary;

  const content = (
    <View
      style={[
        styles.item,
        {
          backgroundColor: danger ? colors.emergencySoft : colors.card,
          borderColor: danger ? colors.emergency : colors.border,
          flexDirection: rowDirection,
        },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: danger ? colors.card : colors.blueSoft }]}>
        {loading ? <ActivityIndicator color={tone} /> : icon}
      </View>
      <View style={[styles.copy, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
        <Text
          numberOfLines={1}
          style={[
            styles.title,
            {
              color: danger ? colors.emergency : colors.text,
              textAlign,
              writingDirection,
            },
          ]}
        >
          {title}
        </Text>
        <Text
          numberOfLines={2}
          style={[styles.subtitle, { color: colors.muted, textAlign, writingDirection }]}
        >
          {subtitle}
        </Text>
      </View>
      {badgeLabel ? <StatusBadge compact label={badgeLabel} variant={badgeVariant} /> : null}
      {value ? (
        <Text numberOfLines={1} style={[styles.value, { color: tone, writingDirection }]}>
          {value}
        </Text>
      ) : null}
      {onPress ? (
        <View style={[styles.chevronBox, { backgroundColor: colors.background }]}>
          <Chevron size={18} color={tone} strokeWidth={2.5} />
        </View>
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <PressableScale
      disabled={loading}
      onPress={onPress}
      accessibilityLabel={title}
      style={styles.pressable}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: radius.lg,
  },
  item: {
    minHeight: 78,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    ...typography.label,
    fontSize: 15,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 12,
  },
  value: {
    ...typography.caption,
    fontSize: 12,
    fontWeight: '900',
    maxWidth: 86,
  },
  chevronBox: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
