import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Phone, UserRound, UsersRound } from 'lucide-react-native';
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
import { emptyProfile } from '../data/mockData';
import { hasBackendUrl, syncBackendProfile } from '../services/mobileBackendApi';
import { saveEmergencyProfile, updateEmergencyProfile } from '../storage/storage';
import { colors, radius, spacing, typography } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EmergencyContact'>;

const relationshipOptions = ['Father', 'Mother', 'Brother', 'Sister', 'Wife', 'Husband', 'Friend', 'Other'];

export function EmergencyContactScreen({ navigation }: Props) {
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState(
    'Please complete contact name, phone number, and relationship.'
  );

  const save = async () => {
    if (!contactName.trim() || !contactPhone.trim() || !relationship.trim()) {
      setFeedbackMessage('Please complete contact name, phone number, and relationship.');
      setFeedbackVisible(true);
      return;
    }

    setLoading(true);
    const nextProfile = await updateEmergencyProfile((profile) => ({
      ...(profile ?? emptyProfile),
      emergencyContact: {
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        relationship: relationship.trim(),
      },
    }));

    try {
      if (hasBackendUrl()) {
        const syncedProfile = await syncBackendProfile(nextProfile);
        await saveEmergencyProfile(syncedProfile);
      }
      navigation.navigate('PrivacyConsent');
    } catch (error) {
      setFeedbackMessage(error instanceof Error ? error.message : 'Unable to save emergency contact.');
      setFeedbackVisible(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Screen>
        <SectionTitle
          title="Emergency Contact"
          subtitle="Add a trusted contact emergency teams can reach quickly."
        />
        <StepIndicator currentStep={4} />

        <GlassCard style={styles.preview}>
        <View style={styles.previewIcon}>
          <UsersRound size={24} color={colors.secondary} strokeWidth={2.5} />
        </View>
        <View style={styles.previewText}>
          <Text style={styles.previewLabel}>Contact Preview</Text>
          <Text style={styles.previewName}>{contactName.trim() || 'Contact Name'}</Text>
          <Text style={styles.previewMeta}>
            {(relationship.trim() || 'Relationship') + ' · ' + (contactPhone.trim() || 'Phone number')}
          </Text>
        </View>
        </GlassCard>

        <GlassCard>
        <View style={styles.form}>
          <AppInput
            label="Contact Name"
            placeholder="Ahmad Khaled"
            value={contactName}
            icon={<UserRound size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={setContactName}
          />
          <AppInput
            label="Contact Phone Number"
            placeholder="0797654321"
            keyboardType="phone-pad"
            value={contactPhone}
            icon={<Phone size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={setContactPhone}
          />
        </View>
        </GlassCard>

        <GlassCard>
        <View style={styles.group}>
          <Text style={styles.label}>Relationship</Text>
          <View style={styles.chipGrid}>
            {relationshipOptions.map((item) => (
              <SelectableChip
                key={item}
                label={item}
                selected={relationship === item}
                onPress={() => setRelationship(item)}
              />
            ))}
          </View>
        </View>
        </GlassCard>
        <AppButton
          title="Save Emergency Contact"
          loading={loading}
          disabled={loading}
          accessibilityLabel="Save Emergency Contact"
          onPress={save}
        />
      </Screen>
      <AppModal
        visible={feedbackVisible}
        variant="warning"
        title="Emergency contact needed"
        message={feedbackMessage}
        primaryLabel="OK"
        onPrimary={() => setFeedbackVisible(false)}
        onClose={() => setFeedbackVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  previewIcon: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: {
    flex: 1,
    gap: spacing.xxs,
  },
  previewLabel: {
    color: colors.muted,
    ...typography.caption,
    textTransform: 'uppercase',
  },
  previewName: {
    color: colors.text,
    ...typography.h3,
  },
  previewMeta: {
    color: colors.muted,
    ...typography.caption,
  },
  form: {
    gap: spacing.lg,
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
});
