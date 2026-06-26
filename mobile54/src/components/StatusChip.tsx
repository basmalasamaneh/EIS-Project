import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, shadows, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';

type Props = {
  title: string;
  status: string;
  completed: boolean;
  icon?: ReactNode;
  hint?: string;
  onPress?: () => void;
};

export function StatusChip({ title, status, completed, icon, hint, onPress }: Props) {
  const { colors, isRTL } = useAppSettings();
  const card = (
    <View
      style={[
        styles.card,
        {
          alignItems: isRTL ? 'flex-end' : 'flex-start',
          backgroundColor: completed ? colors.successSoft : colors.warningSoft,
          borderColor: completed ? colors.success : colors.warning,
          shadowColor: colors.shadow,
        },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.card }]}>{icon}</View>
      <Text
        numberOfLines={2}
        style={[
          styles.title,
          {
            color: colors.text,
            textAlign: isRTL ? 'right' : 'left',
            writingDirection: isRTL ? 'rtl' : 'ltr',
          },
        ]}
      >
        {title}
      </Text>
      <Text
        numberOfLines={2}
        style={[
          styles.status,
          {
            color: completed ? colors.success : colors.warning,
            textAlign: isRTL ? 'right' : 'left',
            writingDirection: isRTL ? 'rtl' : 'ltr',
          },
        ]}
      >
        {status}
      </Text>
      {hint ? (
        <Text
          numberOfLines={1}
          style={[
            styles.hint,
            {
              color: colors.muted,
              textAlign: isRTL ? 'right' : 'left',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
          ]}
        >
          {hint}
        </Text>
      ) : null}
    </View>
  );

  if (!onPress) {
    return card;
  }

  return (
    <PressableScale style={styles.pressable} onPress={onPress} accessibilityLabel={title}>
      {card}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 126,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
    ...shadows.sm,
  },
  pressable: {
    flex: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.caption,
    fontSize: 12,
  },
  status: {
    ...typography.caption,
    fontSize: 11,
  },
  hint: {
    ...typography.caption,
    fontSize: 10,
  },
});
