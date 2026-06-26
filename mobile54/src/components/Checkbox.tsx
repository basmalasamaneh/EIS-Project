import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  checked: boolean;
  onToggle: () => void;
};

export function Checkbox({ label, checked, onToggle }: Props) {
  const { colors, isRTL } = useAppSettings();

  return (
    <PressableScale onPress={onToggle} accessibilityLabel={label} style={styles.pressable}>
      <View style={[styles.row, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
      <View
        style={[
          styles.box,
          {
            borderColor: checked ? colors.primary : colors.border,
            backgroundColor: checked ? colors.primary : colors.surface,
          },
        ]}
      >
        {checked ? <Ionicons name="checkmark" size={16} color={colors.surface} /> : null}
      </View>
      <Text
        style={[
          styles.label,
          {
            color: colors.text,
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
  pressable: {
    borderRadius: 10,
  },
  row: {
    minHeight: 42,
    alignItems: 'center',
    gap: 10,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
});
