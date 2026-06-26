import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';
import { GlassCard } from './GlassCard';
import { PressableScale } from './PressableScale';
import { StatusBadge } from './StatusBadge';

type ProfileRow = {
  label: string;
  value?: string;
  description?: string;
};

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

type Props = {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  rows: ProfileRow[];
  statusLabel?: string;
  statusVariant?: BadgeVariant;
  actionLabel?: string;
  onActionPress?: () => void;
  accentBackground?: string;
};

export function ProfileSectionCard({
  title,
  subtitle,
  icon,
  rows,
  statusLabel,
  statusVariant = 'neutral',
  actionLabel,
  onActionPress,
  accentBackground,
}: Props) {
  const { colors, isRTL, t } = useAppSettings();
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const rowDirection = isRTL ? 'row-reverse' : 'row';

  return (
    <GlassCard style={styles.card}>
      <View style={[styles.header, { flexDirection: rowDirection }]}>
        <View style={[styles.iconBox, { backgroundColor: accentBackground ?? colors.blueSoft }]}>
          {icon}
        </View>
        <View style={[styles.headerCopy, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
          <Text style={[styles.title, { color: colors.text, textAlign, writingDirection }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.muted, textAlign, writingDirection }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {statusLabel ? (
          <StatusBadge compact label={statusLabel} variant={statusVariant} />
        ) : null}
      </View>

      <View style={styles.rows}>
        {rows.map((row) => (
          <View
            key={row.label}
            style={[
              styles.row,
              {
                backgroundColor: colors.background,
                alignItems: isRTL ? 'flex-end' : 'flex-start',
              },
            ]}
          >
            <Text
              style={[
                styles.value,
                {
                  color: colors.text,
                  textAlign,
                  writingDirection,
                },
              ]}
            >
              {row.value?.trim() ? row.value : t('common.notAdded')}
            </Text>
            <Text
              style={[
                styles.label,
                {
                  color: colors.muted,
                  textAlign,
                  writingDirection,
                },
              ]}
            >
              {row.label}
            </Text>
            {row.description ? (
              <Text style={[styles.description, { color: colors.muted, textAlign, writingDirection }]}>
                {row.description}
              </Text>
            ) : null}
          </View>
        ))}
      </View>

      {actionLabel && onActionPress ? (
        <PressableScale onPress={onActionPress} accessibilityLabel={actionLabel} style={styles.action}>
          <View style={[styles.actionInner, { backgroundColor: colors.blueSoft }]}>
            <Text style={[styles.actionText, { color: colors.secondary, writingDirection }]}>
              {actionLabel}
            </Text>
          </View>
        </PressableScale>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
  },
  rows: {
    gap: spacing.md,
  },
  row: {
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  label: {
    ...typography.caption,
  },
  value: {
    ...typography.label,
    fontSize: 15,
  },
  description: {
    ...typography.caption,
    fontSize: 12,
  },
  action: {
    borderRadius: radius.md,
  },
  actionInner: {
    minHeight: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  actionText: {
    ...typography.label,
    fontSize: 14,
    textAlign: 'center',
  },
});
