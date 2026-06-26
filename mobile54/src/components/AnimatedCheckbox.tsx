import { Check } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  checked: boolean;
  onToggle: () => void;
};

export function AnimatedCheckbox({ label, checked, onToggle }: Props) {
  const { colors, isRTL } = useAppSettings();

  return (
    <PressableScale
      onPress={onToggle}
      style={[
        styles.row,
        {
          borderColor: checked ? colors.secondary : colors.border,
          backgroundColor: checked ? colors.blueSoft : colors.card,
        },
      ]}
    >
      <View style={[styles.content, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <View
          style={[
            styles.box,
            {
              borderColor: checked ? colors.secondary : colors.border,
              backgroundColor: checked ? colors.secondary : colors.card,
            },
          ]}
        >
          {checked ? <Check size={15} color={colors.surface} strokeWidth={3} /> : null}
        </View>
        <Text
          style={[
            styles.label,
            {
              color: checked ? colors.secondary : colors.text,
              textAlign: isRTL ? 'right' : 'left',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
          ]}
        >
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  content: {
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    ...typography.label,
  },
});
