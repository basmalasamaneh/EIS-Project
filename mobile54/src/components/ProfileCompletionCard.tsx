import { CheckCircle2 } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, shadows, spacing, typography } from '../theme';

type Props = {
  title: string;
};

export function ProfileCompletionCard({ title }: Props) {
  const { colors, isRTL } = useAppSettings();

  return (
    <View
      style={[
        styles.card,
        {
          borderColor: colors.success,
          backgroundColor: colors.successSoft,
          flexDirection: isRTL ? 'row-reverse' : 'row',
          shadowColor: colors.shadow,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: colors.card }]}>
        <CheckCircle2 size={22} color={colors.success} strokeWidth={2.6} />
      </View>
      <Text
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
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.sm,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    ...typography.label,
  },
});
