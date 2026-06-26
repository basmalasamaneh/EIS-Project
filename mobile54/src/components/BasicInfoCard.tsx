import {
  ChevronLeft,
  ChevronRight,
  Droplet,
  IdCard,
  Phone,
  PhoneCall,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { radius, spacing, typography } from '../theme';
import { EmergencyProfile } from '../types';
import { GlassCard } from './GlassCard';
import { PressableScale } from './PressableScale';
import { StatusBadge } from './StatusBadge';

type Props = {
  profile: EmergencyProfile;
  onDriverPress?: () => void;
  onPhonePress?: () => void;
  onPlatePress?: () => void;
  onMedicalPress?: () => void;
  onContactPress?: () => void;
  onStatusPress?: () => void;
};

export function BasicInfoCard({
  profile,
  onDriverPress,
  onPhonePress,
  onPlatePress,
  onMedicalPress,
  onContactPress,
  onStatusPress,
}: Props) {
  const { colors, isRTL, t } = useAppSettings();
  const completed = Boolean(profile.profileCompleted);

  return (
    <GlassCard style={styles.card}>
      <View style={[styles.header, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <View style={[styles.titleWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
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
            {t('home.basicInfo')}
          </Text>
          <Text
            style={[
              styles.subtitle,
              {
                color: colors.muted,
                textAlign: isRTL ? 'right' : 'left',
                writingDirection: isRTL ? 'rtl' : 'ltr',
              },
            ]}
          >
            {t('home.basicInfoSubtitle')}
          </Text>
        </View>
        <StatusBadge
          compact
          label={completed ? t('common.completed') : t('common.incomplete')}
          variant={completed ? 'success' : 'warning'}
        />
      </View>

      <View style={styles.rows}>
        <InfoRow
          label={t('home.driverName')}
          value={profile.user.fullName}
          icon={<UserRound size={18} color={colors.secondary} strokeWidth={2.4} />}
          onPress={onDriverPress}
        />
        <InfoRow
          label={t('home.phoneNumber')}
          value={profile.user.phoneNumber}
          icon={<Phone size={18} color={colors.secondary} strokeWidth={2.4} />}
          onPress={onPhonePress}
        />
        <InfoRow
          label={t('home.plateNumber')}
          value={profile.vehicle.plateNumber}
          icon={<IdCard size={18} color={colors.secondary} strokeWidth={2.4} />}
          onPress={onPlatePress}
        />
        <InfoRow
          label={t('home.bloodType')}
          value={profile.medicalProfile.bloodType}
          icon={<Droplet size={18} color={colors.emergency} strokeWidth={2.4} />}
          onPress={onMedicalPress}
        />
        <InfoRow
          label={t('home.emergencyContact')}
          value={profile.emergencyContact.contactName}
          icon={<PhoneCall size={18} color={colors.success} strokeWidth={2.4} />}
          onPress={onContactPress}
        />
        <InfoRow
          label={t('home.profileStatus')}
          value={completed ? t('common.completed') : t('common.needsCompletion')}
          icon={<ShieldCheck size={18} color={completed ? colors.success : colors.warning} strokeWidth={2.4} />}
          onPress={onStatusPress}
        />
      </View>
    </GlassCard>
  );
}

function InfoRow({
  label,
  value,
  icon,
  onPress,
}: {
  label: string;
  value?: string;
  icon: React.ReactNode;
  onPress?: () => void;
}) {
  const { colors, isRTL, t } = useAppSettings();
  const displayValue = value?.trim() ? value : t('common.notAdded');
  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  const row = (
    <View
      style={[
        styles.row,
        {
          backgroundColor: colors.background,
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
      ]}
    >
      <View style={[styles.rowText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
        <Text
          style={[
            styles.label,
            {
              color: colors.muted,
              textAlign: isRTL ? 'right' : 'left',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[
            styles.value,
            {
              color: colors.text,
              textAlign: isRTL ? 'right' : 'left',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
          ]}
        >
          {displayValue}
        </Text>
      </View>
      <View style={[styles.iconBox, { backgroundColor: colors.card }]}>{icon}</View>
      {onPress ? (
        <View style={styles.chevron}>
          <Chevron size={18} color={colors.muted} strokeWidth={2.5} />
        </View>
      ) : null}
    </View>
  );

  if (!onPress) {
    return row;
  }

  return (
    <PressableScale onPress={onPress} accessibilityLabel={label} style={styles.rowPressable}>
      {row}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
  },
  header: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleWrap: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.h3,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
  },
  rows: {
    gap: spacing.md,
  },
  rowPressable: {
    borderRadius: radius.md,
  },
  row: {
    minHeight: 54,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: spacing.xxs,
  },
  label: {
    ...typography.caption,
  },
  value: {
    ...typography.label,
    fontSize: 15,
  },
  chevron: {
    width: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
