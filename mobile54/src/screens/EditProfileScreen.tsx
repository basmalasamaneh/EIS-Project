import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Car,
  HeartPulse,
  Phone,
  PhoneCall,
  UserRound,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { AppModal } from '../components/AppModal';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { emptyProfile } from '../data/mockData';
import { hasBackendUrl, syncBackendProfile } from '../services/mobileBackendApi';
import { getEmergencyProfile, saveEmergencyProfile } from '../storage/storage';
import { colors, radius, spacing, typography } from '../theme';
import { EmergencyProfile, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

export function EditProfileScreen({ navigation }: Props) {
  const [profile, setProfile] = useState<EmergencyProfile>(emptyProfile);
  const [saving, setSaving] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getEmergencyProfile().then((data) => setProfile(data ?? emptyProfile));
    }, [])
  );

  const save = async () => {
    setSaving(true);
    const nextProfile: EmergencyProfile = {
      ...profile,
      medicalProfile: {
        ...profile.medicalProfile,
        chronicDiseases: profile.medicalProfile.chronicDiseases.length
          ? profile.medicalProfile.chronicDiseases
          : ['None'],
      },
    };

    try {
      const syncedProfile = hasBackendUrl() ? await syncBackendProfile(nextProfile) : nextProfile;
      await saveEmergencyProfile(syncedProfile);
      setSuccessVisible(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Screen>
        <SectionTitle title="Edit EIS Profile" subtitle="Update your saved emergency profile." />

        <GlassCard>
          <SectionHeader title="Driver Information" icon={<UserRound size={21} color={colors.primary} strokeWidth={2.5} />} />
          <View style={styles.group}>
            <AppInput
              label="Full Name"
              value={profile.user.fullName}
              icon={<UserRound size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(value) => setProfile((current) => ({ ...current, user: { ...current.user, fullName: value } }))}
            />
            <AppInput
              label="Phone Number"
              keyboardType="phone-pad"
              value={profile.user.phoneNumber}
              icon={<Phone size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(value) => setProfile((current) => ({ ...current, user: { ...current.user, phoneNumber: value } }))}
            />
          </View>
        </GlassCard>

        <GlassCard>
          <SectionHeader title="Vehicle Information" icon={<Car size={21} color={colors.primary} strokeWidth={2.5} />} />
          <View style={styles.group}>
            <AppInput label="Plate Number" value={profile.vehicle.plateNumber} onChangeText={(value) => setProfile((current) => ({ ...current, vehicle: { ...current.vehicle, plateNumber: value } }))} />
            <AppInput label="Vehicle Type" value={profile.vehicle.vehicleType} onChangeText={(value) => setProfile((current) => ({ ...current, vehicle: { ...current.vehicle, vehicleType: value } }))} />
            <AppInput label="Vehicle Color" value={profile.vehicle.vehicleColor} onChangeText={(value) => setProfile((current) => ({ ...current, vehicle: { ...current.vehicle, vehicleColor: value } }))} />
            <AppInput label="Manufacturing Year" keyboardType="number-pad" value={profile.vehicle.manufacturingYear} onChangeText={(value) => setProfile((current) => ({ ...current, vehicle: { ...current.vehicle, manufacturingYear: value } }))} />
          </View>
        </GlassCard>

        <GlassCard>
          <SectionHeader title="Medical Profile" icon={<HeartPulse size={21} color={colors.emergency} strokeWidth={2.5} />} />
          <View style={styles.group}>
            <AppInput label="Blood Type" value={profile.medicalProfile.bloodType} onChangeText={(value) => setProfile((current) => ({ ...current, medicalProfile: { ...current.medicalProfile, bloodType: value } }))} />
            <AppInput
              label="Chronic Diseases"
              value={profile.medicalProfile.chronicDiseases.join(', ')}
              onChangeText={(value) =>
                setProfile((current) => ({
                  ...current,
                  medicalProfile: {
                    ...current.medicalProfile,
                    chronicDiseases: value.split(',').map((item) => item.trim()).filter(Boolean),
                  },
                }))
              }
            />
            <AppInput label="Drug Allergies" value={profile.medicalProfile.drugAllergies} onChangeText={(value) => setProfile((current) => ({ ...current, medicalProfile: { ...current.medicalProfile, drugAllergies: value } }))} />
            <AppInput label="Current Medications" value={profile.medicalProfile.currentMedications} onChangeText={(value) => setProfile((current) => ({ ...current, medicalProfile: { ...current.medicalProfile, currentMedications: value } }))} />
            <AppInput label="Medical Notes" value={profile.medicalProfile.medicalNotes} onChangeText={(value) => setProfile((current) => ({ ...current, medicalProfile: { ...current.medicalProfile, medicalNotes: value } }))} multiline style={styles.textArea} />
          </View>
        </GlassCard>

        <GlassCard>
          <SectionHeader title="Emergency Contact" icon={<PhoneCall size={21} color={colors.secondary} strokeWidth={2.5} />} />
          <View style={styles.group}>
            <AppInput label="Contact Name" value={profile.emergencyContact.contactName} onChangeText={(value) => setProfile((current) => ({ ...current, emergencyContact: { ...current.emergencyContact, contactName: value } }))} />
            <AppInput label="Contact Phone Number" keyboardType="phone-pad" value={profile.emergencyContact.contactPhone} onChangeText={(value) => setProfile((current) => ({ ...current, emergencyContact: { ...current.emergencyContact, contactPhone: value } }))} />
            <AppInput label="Relationship" value={profile.emergencyContact.relationship} onChangeText={(value) => setProfile((current) => ({ ...current, emergencyContact: { ...current.emergencyContact, relationship: value } }))} />
          </View>
        </GlassCard>

        <View style={styles.actions}>
          <AppButton
            title="Save Changes"
            loading={saving}
            disabled={saving}
            accessibilityLabel="Save Changes"
            onPress={save}
          />
          <AppButton title="Cancel" variant="outline" disabled={saving} onPress={() => navigation.goBack()} />
        </View>
      </Screen>

      <AppModal
        visible={successVisible}
        variant="success"
        title="Profile updated"
        message="EIS profile updated successfully."
        primaryLabel="Back to Profile"
        onPrimary={() => {
          setSuccessVisible(false);
          navigation.navigate('MainTabs', { screen: 'EmergencyProfile' });
        }}
        onClose={() => setSuccessVisible(false)}
      />
    </>
  );
}

function SectionHeader({ title, icon }: { title: string; icon: React.ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>{icon}</View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  sectionIcon: {
    width: 40,
    height: 40,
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
  group: {
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.md,
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
});
