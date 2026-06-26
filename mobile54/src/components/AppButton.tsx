import { ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';

type ButtonVariant = 'primary' | 'secondary' | 'emergency' | 'outline' | 'ghost' | 'danger' | 'light';

type Props = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  accessibilityLabel,
}: Props) {
  const { colors } = useAppSettings();
  const resolvedVariant = variant === 'danger' ? 'emergency' : variant;
  const darkText = resolvedVariant === 'outline' || resolvedVariant === 'ghost' || resolvedVariant === 'light';
  const variantStyle = {
    primary: { backgroundColor: colors.primary },
    secondary: { backgroundColor: colors.secondary },
    emergency: { backgroundColor: colors.emergency },
    outline: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      shadowOpacity: 0,
      elevation: 0,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: colors.border,
      shadowOpacity: 0,
      elevation: 0,
    },
    light: { backgroundColor: colors.card },
  }[resolvedVariant];

  return (
    <PressableScale
      disabled={disabled || loading}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? title}
      style={[
        styles.base,
        { shadowColor: colors.shadow },
        variantStyle,
        disabled || loading ? styles.disabled : null,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={darkText ? colors.secondary : colors.surface} />
        ) : (
          icon
        )}
        <Text
          style={[
            styles.text,
            { color: darkText ? colors.secondary : colors.surface },
          ]}
          numberOfLines={2}
        >
          {title}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: radius.lg,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  content: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  text: {
    ...typography.label,
    fontSize: 16,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.52,
  },
});
