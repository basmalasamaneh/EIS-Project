import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { AppColors, radius, spacing, typography } from '../theme';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

type Props = {
  label: string;
  variant?: BadgeVariant;
  tone?: BadgeVariant;
  compact?: boolean;
};

export function StatusBadge({ label, variant, tone, compact }: Props) {
  const { colors, isRTL } = useAppSettings();
  const resolvedVariant = variant ?? tone ?? 'neutral';
  const variantStyle = getVariantStyle(resolvedVariant, colors);

  return (
    <View style={[styles.badge, compact && styles.compact, variantStyle.badge]}>
      <Text
        style={[
          styles.text,
          compact && styles.compactText,
          { color: variantStyle.text, writingDirection: isRTL ? 'rtl' : 'ltr' },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function getVariantStyle(variant: BadgeVariant, colors: AppColors) {
  const stylesByVariant = {
    success: {
      badge: { backgroundColor: colors.successSoft, borderColor: colors.success },
      text: colors.success,
    },
    danger: {
      badge: { backgroundColor: colors.emergencySoft, borderColor: colors.emergency },
      text: colors.emergency,
    },
    warning: {
      badge: { backgroundColor: colors.warningSoft, borderColor: colors.warning },
      text: colors.warning,
    },
    info: {
      badge: { backgroundColor: colors.tealSoft, borderColor: colors.teal },
      text: colors.teal,
    },
    neutral: {
      badge: { backgroundColor: colors.blueSoft, borderColor: colors.border },
      text: colors.secondary,
    },
  };

  return stylesByVariant[variant];
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
  },
  compact: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  text: {
    ...typography.caption,
    fontWeight: '900',
  },
  compactText: {
    fontSize: 10,
    lineHeight: 14,
  },
});
