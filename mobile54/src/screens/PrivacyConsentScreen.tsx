import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AnimatedCheckbox } from '../components/AnimatedCheckbox';
import { AppButton } from '../components/AppButton';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { StepIndicator } from '../components/StepIndicator';
import { emptyProfile } from '../data/mockData';
import { acceptBackendConsent, hasBackendUrl, syncBackendProfile } from '../services/mobileBackendApi';
import { updateEmergencyProfile } from '../storage/storage';
import { colors, radius, spacing, typography } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'PrivacyConsent'>;

const bullets = [
  'Only authorized emergency teams can access this information.',
  'Data is used only during accident response.',
  'Access is linked to your registered vehicle plate.',
];

export function PrivacyConsentScreen({ navigation }: Props) {
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const complete = async () => {
    if (!accepted) return;

    setLoading(true);
    const nextProfile = await updateEmergencyProfile((profile) => ({
      ...(profile ?? emptyProfile),
      consent: { accepted: true, acceptedAt: new Date().toISOString() },
      profileCompleted: true,
    }));

    try {
      if (hasBackendUrl()) {
        await syncBackendProfile(nextProfile);
        await acceptBackendConsent();
      }
      navigation.navigate('ProfileCompleted');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SectionTitle
        title="Privacy & Emergency Access"
        subtitle="Review and approve how EIS can use your emergency profile."
      />
      <StepIndicator currentStep={5} />

      <GlassCard style={styles.secureCard}>
        <View style={styles.lockIcon}>
          <LockKeyhole size={28} color={colors.primary} strokeWidth={2.5} />
        </View>
        <Text style={styles.cardTitle}>Secure emergency access</Text>
        <Text style={styles.cardBody}>
          Your medical and emergency information will only be shown to authorized emergency teams if an accident is detected and linked to your registered vehicle plate number.
        </Text>
        <View style={styles.bullets}>
          {bullets.map((item) => (
            <View key={item} style={styles.bulletRow}>
              <CheckCircle2 size={17} color={colors.success} strokeWidth={2.5} />
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>
      </GlassCard>

      <AnimatedCheckbox
        checked={accepted}
        onToggle={() => setAccepted((value) => !value)}
        label="I agree to share my emergency profile with authorized emergency teams only during accident response."
      />

      <AppButton
        title="Complete EIS Profile"
        loading={loading}
        disabled={!accepted || loading}
        accessibilityLabel="Complete Profile"
        icon={<ShieldCheck size={19} color={colors.surface} strokeWidth={2.5} />}
        onPress={complete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  secureCard: {
    gap: spacing.md,
  },
  lockIcon: {
    width: 58,
    height: 58,
    borderRadius: radius.lg,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: colors.text,
    ...typography.h3,
  },
  cardBody: {
    color: colors.muted,
    ...typography.body,
  },
  bullets: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bulletText: {
    flex: 1,
    color: colors.text,
    ...typography.caption,
    fontSize: 13,
  },
});
