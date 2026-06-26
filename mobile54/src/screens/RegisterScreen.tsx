import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { KeyRound, Phone, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { StepIndicator } from '../components/StepIndicator';
import { emptyProfile } from '../data/mockData';
import { hasBackendUrl, registerDriverAccount } from '../services/mobileBackendApi';
import { saveEmergencyProfile, setLoggedIn } from '../storage/storage';
import { colors, spacing } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

type RegisterErrors = Partial<Record<'fullName' | 'phoneNumber' | 'password' | 'confirmPassword' | 'form', string>>;

export function RegisterScreen({ navigation }: Props) {
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const nextErrors: RegisterErrors = {};

    if (!fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!phoneNumber.trim()) nextErrors.phoneNumber = 'Phone number is required.';
    if (!password.trim()) nextErrors.password = 'Password is required.';
    if (password && password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    if (!confirmPassword.trim()) nextErrors.confirmPassword = 'Please confirm your password.';
    if (password && confirmPassword && password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const continueToVehicle = async () => {
    if (!validate()) return;

    setLoading(true);
    const localProfile = {
      ...emptyProfile,
      user: { fullName: fullName.trim(), phoneNumber: phoneNumber.trim(), password },
    };

    try {
      const nextProfile = hasBackendUrl() ? await registerDriverAccount(localProfile) : localProfile;
      await saveEmergencyProfile(nextProfile);
      await setLoggedIn(true);
      navigation.navigate('FaceCapture');
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'Unable to create account.',
      } as RegisterErrors);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SectionTitle
        title="Create EIS Driver Account"
        subtitle="Start your emergency profile setup."
      />
      <StepIndicator currentStep={1} />
      <GlassCard>
        <View style={styles.form}>
          {errors.form ? <AppInput label="Error" value={errors.form} editable={false} /> : null}
          <AppInput
            label="Full Name"
            placeholder="Omar Khaled"
            value={fullName}
            error={errors.fullName}
            icon={<UserRound size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setFullName(value);
              setErrors((current) => ({ ...current, fullName: undefined }));
            }}
          />
          <AppInput
            label="Phone Number"
            placeholder="0791234567"
            keyboardType="phone-pad"
            value={phoneNumber}
            error={errors.phoneNumber}
            icon={<Phone size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setPhoneNumber(value);
              setErrors((current) => ({ ...current, phoneNumber: undefined }));
            }}
          />
          <AppInput
            label="Password"
            placeholder="Create password"
            secureTextEntry
            value={password}
            error={errors.password}
            icon={<KeyRound size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
          />
          <AppInput
            label="Confirm Password"
            placeholder="Repeat password"
            secureTextEntry
            value={confirmPassword}
            error={errors.confirmPassword}
            icon={<KeyRound size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setConfirmPassword(value);
              setErrors((current) => ({ ...current, confirmPassword: undefined }));
            }}
          />
        </View>
      </GlassCard>
      <AppButton
        title="Continue to Face Capture"
        loading={loading}
        disabled={loading}
        accessibilityLabel="Continue to Face Capture"
        onPress={continueToVehicle}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg,
  },
});
