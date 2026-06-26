import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { HeartPulse, Pill, ShieldPlus, Stethoscope } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { AppModal } from '../components/AppModal';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { SelectableChip } from '../components/SelectableChip';
import { StepIndicator } from '../components/StepIndicator';
import { bloodTypes, chronicDiseaseOptions, emptyProfile } from '../data/mockData';
import { hasBackendUrl, syncBackendProfile } from '../services/mobileBackendApi';
import { saveEmergencyProfile, updateEmergencyProfile } from '../storage/storage';
import { colors, radius, spacing, typography } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'MedicalProfile'>;

export function MedicalProfileScreen({ navigation }: Props) {
  const [bloodType, setBloodType] = useState('');
  const [chronicDiseases, setChronicDiseases] = useState<string[]>([]);
  const [drugAllergies, setDrugAllergies] = useState('');
  const [currentMedications, setCurrentMedications] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const toggleDisease = (disease: string) => {
    if (disease === 'None') {
      setChronicDiseases((current) => (current.includes('None') ? [] : ['None']));
      return;
    }

    setChronicDiseases((current) => {
      const withoutNone = current.filter((item) => item !== 'None');
      return withoutNone.includes(disease)
        ? withoutNone.filter((item) => item !== disease)
        : [...withoutNone, disease];
    });
  };

  const save = async () => {
    if (!bloodType) {
      setFeedbackMessage('Please select a blood type.');
      return;
    }

    if (chronicDiseases.length === 0) {
      setFeedbackMessage('Please select at least one chronic disease option.');
      return;
    }

    setLoading(true);
    const nextProfile = await updateEmergencyProfile((profile) => ({
      ...(profile ?? emptyProfile),
      medicalProfile: {
        bloodType,
        chronicDiseases,
        drugAllergies: drugAllergies.trim() || 'None reported',
        currentMedications: currentMedications.trim() || 'None reported',
        medicalNotes: medicalNotes.trim() || 'No additional notes',
      },
    }));

    try {
      if (hasBackendUrl()) {
        const syncedProfile = await syncBackendProfile(nextProfile);
        await saveEmergencyProfile(syncedProfile);
      }
      navigation.navigate('EmergencyContact');
    } catch (error) {
      setFeedbackMessage(error instanceof Error ? error.message : 'Unable to save medical profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Screen>
        <SectionTitle
          title="Emergency Medical Profile"
          subtitle="This information helps emergency teams make faster and safer decisions."
        />
        <StepIndicator currentStep={3} />

        <GlassCard style={styles.helperCard}>
        <View style={styles.helperIcon}>
          <ShieldPlus size={22} color={colors.emergency} strokeWidth={2.5} />
        </View>
        <Text style={styles.helperText}>Medical details are available only to authorized emergency teams during accident response.</Text>
        </GlassCard>

        <GlassCard>
        <View style={styles.group}>
          <Text style={styles.label}>Blood Type</Text>
          <View style={styles.chipGrid}>
            {bloodTypes.map((item) => (
              <SelectableChip
                key={item}
                label={item}
                selected={bloodType === item}
                onPress={() => setBloodType(item)}
                icon={<HeartPulse size={15} color={colors.emergency} strokeWidth={2.4} />}
              />
            ))}
          </View>
        </View>
        </GlassCard>

        <GlassCard>
        <View style={styles.group}>
          <Text style={styles.label}>Chronic Diseases</Text>
          <View style={styles.chipGrid}>
            {chronicDiseaseOptions.map((item) => (
              <SelectableChip
                key={item}
                label={item}
                selected={chronicDiseases.includes(item)}
                onPress={() => toggleDisease(item)}
                icon={<Stethoscope size={15} color={colors.muted} strokeWidth={2.4} />}
              />
            ))}
          </View>
        </View>
        </GlassCard>

        <GlassCard>
        <View style={styles.form}>
          <AppInput
            label="Drug Allergies"
            placeholder="Penicillin, Aspirin"
            value={drugAllergies}
            icon={<Pill size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={setDrugAllergies}
          />
          <AppInput
            label="Current Medications"
            placeholder="Insulin, Blood Pressure Medication"
            value={currentMedications}
            icon={<Pill size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={setCurrentMedications}
          />
          <AppInput
            label="Medical Notes"
            placeholder="Patient should not receive specific medication."
            value={medicalNotes}
            onChangeText={setMedicalNotes}
            multiline
            style={styles.textArea}
          />
        </View>
        </GlassCard>
        <AppButton
          title="Save Medical Profile"
          loading={loading}
          disabled={loading}
          accessibilityLabel="Save Medical Profile"
          onPress={save}
        />
      </Screen>
      <AppModal
        visible={Boolean(feedbackMessage)}
        variant="warning"
        title="Medical information needed"
        message={feedbackMessage}
        primaryLabel="OK"
        onPrimary={() => setFeedbackMessage('')}
        onClose={() => setFeedbackMessage('')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  helperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderColor: '#F1B5B5',
    backgroundColor: colors.emergencySoft,
  },
  helperIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    flex: 1,
    color: colors.text,
    ...typography.body,
  },
  group: {
    gap: spacing.md,
  },
  label: {
    color: colors.text,
    ...typography.label,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
});
