import { AlertTriangle, PhoneCall } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadows, spacing, typography } from '../theme';
import { AppButton } from './AppButton';
import { StatusBadge } from './StatusBadge';

type Props = {
  disabled: boolean;
  loading: boolean;
  lastRequestTime?: string;
  onRequest: () => void;
};

export function AssistanceCard({ disabled, loading, lastRequestTime, onRequest }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.icon}>
          <AlertTriangle size={25} color={colors.emergency} strokeWidth={2.5} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>Need help?</Text>
          <Text style={styles.subtitle}>Send an assistance request to the EIS web dashboard.</Text>
        </View>
      </View>

      <AppButton
        title={loading ? 'Sending request...' : 'Request Assistance'}
        variant="emergency"
        loading={loading}
        disabled={disabled || loading}
        icon={<PhoneCall size={20} color={colors.surface} strokeWidth={2.5} />}
        onPress={onRequest}
        style={styles.button}
      />

      {disabled ? (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>Complete your EIS emergency profile before requesting assistance.</Text>
        </View>
      ) : null}

      {lastRequestTime ? (
        <View style={styles.lastRequest}>
          <StatusBadge label="Last Request Status: Sent" variant="success" />
          <Text style={styles.lastRequestTime}>Time: {lastRequestTime}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: '#F1B5B5',
    gap: spacing.lg,
    ...shadows.md,
  },
  header: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.emergencySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    color: colors.text,
    ...typography.h3,
  },
  subtitle: {
    color: colors.muted,
    ...typography.caption,
    fontSize: 13,
  },
  button: {
    minHeight: 62,
  },
  warningBox: {
    borderRadius: radius.md,
    backgroundColor: colors.emergencySoft,
    borderWidth: 1,
    borderColor: '#F1B5B5',
    padding: spacing.md,
  },
  warningText: {
    color: colors.emergency,
    ...typography.caption,
  },
  lastRequest: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  lastRequestTime: {
    color: colors.muted,
    ...typography.caption,
  },
});
