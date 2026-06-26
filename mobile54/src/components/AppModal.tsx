import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  X,
} from 'lucide-react-native';
import { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { AppColors, radius, shadows, spacing, typography } from '../theme';
import { AppButton } from './AppButton';

type Variant = 'success' | 'error' | 'warning' | 'info';

type Props = {
  visible: boolean;
  variant?: Variant;
  title: string;
  message: string;
  children?: ReactNode;
  primaryLabel: string;
  secondaryLabel?: string;
  loadingLabel?: string;
  loading?: boolean;
  icon?: ReactNode;
  onPrimary: () => void;
  onSecondary?: () => void;
  onClose: () => void;
};

export function AppModal({
  visible,
  variant = 'info',
  title,
  message,
  children,
  primaryLabel,
  secondaryLabel,
  loadingLabel = 'Please wait...',
  loading,
  icon,
  onPrimary,
  onSecondary,
  onClose,
}: Props) {
  const { colors, isRTL } = useAppSettings();
  const tone = getVariantTone(variant, colors);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={styles.header}>
            <View style={[styles.iconBox, { backgroundColor: tone.background }]}>
              {icon ?? getDefaultIcon(variant, colors)}
            </View>
            <Pressable
              style={[styles.close, { backgroundColor: colors.background }]}
              onPress={onClose}
              accessibilityLabel="Close modal"
              accessibilityRole="button"
            >
              <X size={20} color={colors.muted} strokeWidth={2.5} />
            </Pressable>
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
          <Text
            style={[
              styles.message,
              {
                color: colors.muted,
                textAlign: isRTL ? 'right' : 'left',
                writingDirection: isRTL ? 'rtl' : 'ltr',
              },
            ]}
          >
            {message}
          </Text>
          {children ? <View style={styles.body}>{children}</View> : null}
          <View style={styles.actions}>
            {secondaryLabel && onSecondary ? (
              <AppButton title={secondaryLabel} variant="outline" onPress={onSecondary} />
            ) : null}
            <AppButton
              title={loading ? loadingLabel : primaryLabel}
              variant={variant === 'error' || variant === 'warning' ? 'emergency' : 'primary'}
              loading={loading}
              disabled={loading}
              onPress={onPrimary}
              accessibilityLabel={primaryLabel}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function getDefaultIcon(variant: Variant, colors: AppColors) {
  if (variant === 'success') {
    return <CheckCircle2 size={30} color={colors.success} strokeWidth={2.5} />;
  }

  if (variant === 'error') {
    return <AlertTriangle size={30} color={colors.emergency} strokeWidth={2.5} />;
  }

  if (variant === 'warning') {
    return <ShieldAlert size={30} color={colors.warning} strokeWidth={2.5} />;
  }

  return <Info size={30} color={colors.secondary} strokeWidth={2.5} />;
}

function getVariantTone(variant: Variant, colors: AppColors) {
  const tone = {
    success: { background: colors.successSoft },
    error: { background: colors.emergencySoft },
    warning: { background: colors.warningSoft },
    info: { background: colors.blueSoft },
  };

  return tone[variant];
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 58, 0.58)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  iconBox: {
    width: 58,
    height: 58,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
  },
  message: {
    ...typography.body,
  },
  body: {
    gap: spacing.md,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
