import {
  Car,
  CheckCircle2,
  LockKeyhole,
  PhoneCall,
  UserRound,
} from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadows, spacing, typography } from '../theme';
import { EmergencyProfile } from '../types';
import { StatusBadge } from './StatusBadge';

type Props = {
  profile: EmergencyProfile | null;
};

type SummaryItemProps = {
  label: string;
  value: string;
  missing?: boolean;
  icon: React.ReactNode;
};

export function ProfileSummaryCard({ profile }: Props) {
  const completed = Boolean(profile?.profileCompleted);
  const consentAccepted = Boolean(profile?.consent.accepted);

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <Text style={styles.eyebrow}>Profile Summary</Text>
          <Text style={styles.title}>Driver readiness status</Text>
        </View>
        <StatusBadge
          label={completed ? 'Completed' : 'Missing data'}
          variant={completed ? 'success' : 'warning'}
        />
      </View>

      <View style={styles.statusRow}>
        <StatusBadge label={completed ? 'Profile Completed' : 'Profile Incomplete'} variant={completed ? 'success' : 'warning'} compact />
        <StatusBadge label={consentAccepted ? 'Consent Accepted' : 'Consent Missing'} variant={consentAccepted ? 'success' : 'warning'} compact />
      </View>

      <View style={styles.grid}>
        <SummaryItem
          icon={<UserRound size={18} color={colors.secondary} strokeWidth={2.4} />}
          label="Driver Name"
          value={profile?.user.fullName || 'Not added'}
          missing={!profile?.user.fullName}
        />
        <SummaryItem
          icon={<Car size={18} color={colors.secondary} strokeWidth={2.4} />}
          label="Plate Number"
          value={profile?.vehicle.plateNumber || 'Not added'}
          missing={!profile?.vehicle.plateNumber}
        />
        <SummaryItem
          icon={<CheckCircle2 size={18} color={completed ? colors.success : colors.warning} strokeWidth={2.4} />}
          label="Profile Status"
          value={completed ? 'Completed' : 'Incomplete'}
          missing={!completed}
        />
        <SummaryItem
          icon={<LockKeyhole size={18} color={consentAccepted ? colors.success : colors.warning} strokeWidth={2.4} />}
          label="Consent"
          value={consentAccepted ? 'Accepted' : 'Not accepted'}
          missing={!consentAccepted}
        />
        <SummaryItem
          icon={<PhoneCall size={18} color={colors.secondary} strokeWidth={2.4} />}
          label="Emergency Contact"
          value={profile?.emergencyContact.contactName || 'Not added'}
          missing={!profile?.emergencyContact.contactName}
        />
      </View>
    </View>
  );
}

function SummaryItem({ icon, label, value, missing }: SummaryItemProps) {
  return (
    <View style={styles.item}>
      <View style={[styles.itemIcon, missing && styles.itemIconWarning]}>{icon}</View>
      <View style={styles.itemText}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, missing && styles.valueWarning]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.lg,
    ...shadows.md,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headingText: {
    flex: 1,
    gap: spacing.xxs,
  },
  eyebrow: {
    color: colors.muted,
    ...typography.caption,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    ...typography.h3,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  grid: {
    gap: spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIconWarning: {
    backgroundColor: colors.warningSoft,
  },
  itemText: {
    flex: 1,
    gap: spacing.xxs,
  },
  label: {
    color: colors.muted,
    ...typography.caption,
  },
  value: {
    color: colors.text,
    ...typography.label,
  },
  valueWarning: {
    color: colors.warning,
  },
});
