import { Check } from 'lucide-react-native';
import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: ReactNode;
};

export function SelectableChip({ label, selected, onPress, icon }: Props) {
  const { colors, isRTL } = useAppSettings();

  return (
    <PressableScale
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? colors.secondary : colors.border,
          backgroundColor: selected ? colors.secondary : colors.card,
        },
      ]}
    >
      <View style={[styles.content, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {selected ? <Check size={15} color={colors.surface} strokeWidth={3} /> : icon}
        <Text
          style={[
            styles.text,
            {
              color: selected ? colors.surface : colors.text,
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
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  content: {
    minHeight: 42,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  text: {
    ...typography.label,
    fontSize: 14,
  },
});
