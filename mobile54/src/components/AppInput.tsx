import { ReactNode, useState } from 'react';
import {
  KeyboardTypeOptions,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  helperText?: string;
  icon?: ReactNode;
  keyboardType?: KeyboardTypeOptions;
  containerStyle?: StyleProp<ViewStyle>;
};

export function AppInput({
  label,
  error,
  helperText,
  icon,
  style,
  containerStyle,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const [focused, setFocused] = useState(false);
  const { colors, isRTL } = useAppSettings();

  return (
    <View style={[styles.wrapper, containerStyle]}>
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
      <View
        style={[
          styles.inputShell,
          {
            borderColor: focused ? colors.secondary : colors.border,
            backgroundColor: error ? colors.emergencySoft : colors.input,
            flexDirection: isRTL ? 'row-reverse' : 'row',
          },
          error ? { borderColor: colors.emergency } : null,
        ]}
      >
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <TextInput
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            {
              color: colors.text,
              textAlign: isRTL ? 'right' : 'left',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
            style,
          ]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
      </View>
      {error ? (
        <Text
          style={[
            styles.error,
            { color: colors.emergency, textAlign: isRTL ? 'right' : 'left' },
          ]}
        >
          {error}
        </Text>
      ) : null}
      {!error && helperText ? (
        <Text
          style={[
            styles.helper,
            { color: colors.muted, textAlign: isRTL ? 'right' : 'left' },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
  },
  inputShell: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  input: {
    flex: 1,
    minHeight: 50,
    fontSize: 15,
    fontWeight: '600',
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    ...typography.caption,
  },
  helper: {
    ...typography.caption,
  },
});
