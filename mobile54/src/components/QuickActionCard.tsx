import { Ionicons } from '@expo/vector-icons';
import { ChevronRight } from 'lucide-react-native';
import { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, shadows, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';

type Props = {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap | ReactElement;
  onPress: () => void;
};

export function QuickActionCard({ title, subtitle, icon, onPress }: Props) {
  const { colors, isRTL } = useAppSettings();
  const rowDirection = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  return (
    <PressableScale
      onPress={onPress}
      style={[
        styles.card,
        {
          borderColor: colors.border,
          backgroundColor: colors.card,
          shadowColor: colors.shadow,
        },
      ]}
    >
      <View style={[styles.content, { flexDirection: rowDirection }]}>
        <View style={[styles.icon, { backgroundColor: colors.blueSoft }]}>
          {typeof icon === 'string' ? (
            <Ionicons name={icon} size={22} color={colors.primary} />
          ) : (
            icon
          )}
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: colors.text, textAlign }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: colors.muted, textAlign }]}>{subtitle}</Text>
        </View>
        <ChevronRight
          size={18}
          color={colors.muted}
          strokeWidth={2.4}
          style={{ transform: [{ scaleX: isRTL ? -1 : 1 }] }}
        />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 82,
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadows.sm,
  },
  content: {
    minHeight: 82,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    ...typography.label,
    fontSize: 15,
  },
  subtitle: {
    ...typography.caption,
  },
});
