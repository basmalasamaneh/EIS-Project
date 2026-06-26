import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Car,
  HeartPulse,
  LockKeyhole,
  PhoneCall,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { ReactNode, useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { StatusBadge } from '../components/StatusBadge';
import { getEmergencyProfile } from '../storage/storage';
import { colors, radius, spacing, typography } from '../theme';
import { EmergencyProfile, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'MyProfile'>;

export function MyProfileScreen({ navigation }: Props) {
  const [profile, setProfile] = useState<EmergencyProfile | null>(null);

  useFocusEffect(
    useCallback(() => {
      getEmergencyProfile().then(setProfile).catch(() => setProfile(null));
    }, [])
  );

  return (
    <Screen>
      <View style={styles.headerRow}>
        <SectionTitle
          title="My EIS Emergency Profile"
          subtitle="Your driver information prepared for authorized emergency response."
        />
        <StatusBadge label={profile?.profileCompleted ? 'Completed' : 'Draft'} variant={profile?.profileCompleted ? 'success' : 'warning'} />
      </View>

      <ProfileSection
        title="Driver Information"
        icon={<UserRound size={22} color={colors.primary} strokeWidth={2.5} />}
        rows={[
          ['Full Name', profile?.user.fullName],
          ['Phone Number', profile?.user.phoneNumber],
        ]}
      />
      <ProfileSection
        title="Vehicle Information"
        icon={<Car size={22} color={colors.primary} strokeWidth={2.5} />}
        rows={[
          ['Plate Number', profile?.vehicle.plateNumber],
          ['Vehicle Type', profile?.vehicle.vehicleType],
          ['Vehicle Color', profile?.vehicle.vehicleColor],
          ['Manufacturing Year', profile?.vehicle.manufacturingYear],
        ]}
      />
      <ProfileSection
        title="Medical Information"
        icon={<HeartPulse size={22} color={colors.emergency} strokeWidth={2.5} />}
        rows={[
          ['Blood Type', profile?.medicalProfile.bloodType],
          ['Chronic Diseases', profile?.medicalProfile.chronicDiseases.join(', ')],
          ['Drug Allergies', profile?.medicalProfile.drugAllergies],
          ['Current Medications', profile?.medicalProfile.currentMedications],
          ['Medical Notes', profile?.medicalProfile.medicalNotes],
        ]}
      />
      <ProfileSection
        title="Emergency Contact"
        icon={<PhoneCall size={22} color={colors.secondary} strokeWidth={2.5} />}
        rows={[
          ['Contact Name', profile?.emergencyContact.contactName],
          ['Contact Phone Number', profile?.emergencyContact.contactPhone],
          ['Relationship', profile?.emergencyContact.relationship],
        ]}
      />
      <ProfileSection
        title="Privacy Consent"
        icon={<LockKeyhole size={22} color={colors.success} strokeWidth={2.5} />}
        rows={[
          ['Consent Status', profile?.consent.accepted ? 'Accepted' : 'Not accepted'],
          ['Consent Accepted At', profile?.consent.acceptedAt ? new Date(profile.consent.acceptedAt).toLocaleString() : 'Not available'],
        ]}
      />

      <AppButton
        title="Edit Profile"
        icon={<ShieldCheck size={19} color={colors.surface} strokeWidth={2.5} />}
        onPress={() => navigation.navigate('EditProfile')}
      />
      <AppButton title="Back to Home" variant="outline" onPress={() => navigation.goBack()} />
    </Screen>
  );
}

function ProfileSection({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: ReactNode;
  rows: [string, string | undefined][];
}) {
  return (
    <GlassCard>
      <View style={styles.sectionHeader}>
        <View style={styles.iconBox}>{icon}</View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.rows}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value || 'Not added'}</Text>
          </View>
        ))}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    flex: 1,
    color: colors.text,
    ...typography.h3,
  },
  rows: {
    gap: spacing.md,
  },
  row: {
    gap: spacing.xxs,
  },
  label: {
    color: colors.muted,
    ...typography.caption,
  },
  value: {
    color: colors.text,
    ...typography.label,
    lineHeight: 21,
  },
});
