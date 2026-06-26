import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Car, Hash, Info, Palette, Calendar } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { StatusBadge } from '../components/StatusBadge';
import { StepIndicator } from '../components/StepIndicator';
import { emptyProfile } from '../data/mockData';
import { hasBackendUrl, syncBackendProfile } from '../services/mobileBackendApi';
import { saveEmergencyProfile, updateEmergencyProfile } from '../storage/storage';
import { colors, radius, spacing, typography } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'VehicleInfo'>;

type VehicleErrors = Partial<Record<'plateNumber' | 'vehicleType' | 'vehicleColor' | 'manufacturingYear', string>>;

export function VehicleInfoScreen({ navigation }: Props) {
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [manufacturingYear, setManufacturingYear] = useState('');
  const [errors, setErrors] = useState<VehicleErrors>({});
  const [loading, setLoading] = useState(false);
  const previewScale = useSharedValue(1);
  const previewOpacity = useSharedValue(0.85);

  useEffect(() => {
    previewScale.value = withSpring(plateNumber.trim() ? 1.03 : 1, { damping: 10, stiffness: 160 });
    previewOpacity.value = withTiming(plateNumber.trim() ? 1 : 0.85, { duration: 180 });
  }, [plateNumber, previewOpacity, previewScale]);

  const previewStyle = useAnimatedStyle(() => ({
    opacity: previewOpacity.value,
    transform: [{ scale: previewScale.value }],
  }));

  const validate = () => {
    const nextErrors: VehicleErrors = {};
    if (!plateNumber.trim()) nextErrors.plateNumber = 'Plate number is required.';
    if (!vehicleType.trim()) nextErrors.vehicleType = 'Vehicle type is required.';
    if (!vehicleColor.trim()) nextErrors.vehicleColor = 'Vehicle color is required.';
    if (!manufacturingYear.trim()) nextErrors.manufacturingYear = 'Manufacturing year is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const save = async () => {
    if (!validate()) return;

    setLoading(true);
    const nextProfile = await updateEmergencyProfile((profile) => ({
      ...(profile ?? emptyProfile),
      vehicle: {
        plateNumber: plateNumber.trim(),
        vehicleType: vehicleType.trim(),
        vehicleColor: vehicleColor.trim(),
        manufacturingYear: manufacturingYear.trim(),
      },
    }));

    try {
      if (hasBackendUrl()) {
        const syncedProfile = await syncBackendProfile(nextProfile);
        await saveEmergencyProfile(syncedProfile);
      }
      navigation.navigate('MedicalProfile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SectionTitle
        title="Vehicle Registration"
        subtitle="Connect your registered vehicle to EIS accident response workflows."
      />
      <StepIndicator currentStep={2} />

      <GlassCard style={styles.infoCard}>
        <View style={styles.infoIcon}>
          <Info size={21} color={colors.secondary} strokeWidth={2.5} />
        </View>
        <Text style={styles.infoText}>Your plate number links your emergency profile to accident response systems.</Text>
      </GlassCard>

      <Animated.View style={[styles.platePreview, previewStyle]}>
        <Text style={styles.plateLabel}>EIS Plate Preview</Text>
        <Text style={styles.plateText}>Plate: {plateNumber.trim() || '12-34567'}</Text>
        <StatusBadge label={plateNumber.trim() ? 'Vehicle Linked' : 'Waiting for plate'} variant={plateNumber.trim() ? 'info' : 'neutral'} compact />
      </Animated.View>

      <GlassCard>
        <View style={styles.form}>
          <AppInput
            label="Plate Number"
            placeholder="12-34567"
            value={plateNumber}
            error={errors.plateNumber}
            autoCapitalize="characters"
            icon={<Hash size={18} color={colors.secondary} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setPlateNumber(value);
              setErrors((current) => ({ ...current, plateNumber: undefined }));
            }}
          />
          <AppInput
            label="Vehicle Type"
            placeholder="Toyota Corolla"
            value={vehicleType}
            error={errors.vehicleType}
            icon={<Car size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setVehicleType(value);
              setErrors((current) => ({ ...current, vehicleType: undefined }));
            }}
          />
          <AppInput
            label="Vehicle Color"
            placeholder="White"
            value={vehicleColor}
            error={errors.vehicleColor}
            icon={<Palette size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setVehicleColor(value);
              setErrors((current) => ({ ...current, vehicleColor: undefined }));
            }}
          />
          <AppInput
            label="Manufacturing Year"
            placeholder="2020"
            keyboardType="number-pad"
            value={manufacturingYear}
            error={errors.manufacturingYear}
            icon={<Calendar size={18} color={colors.muted} strokeWidth={2.4} />}
            onChangeText={(value) => {
              setManufacturingYear(value);
              setErrors((current) => ({ ...current, manufacturingYear: undefined }));
            }}
          />
        </View>
      </GlassCard>
      <View style={{ gap: spacing.md, marginTop: spacing.md }}>
        <AppButton
          title="Save Vehicle Info"
          loading={loading}
          disabled={loading}
          accessibilityLabel="Save Vehicle Info"
          onPress={save}
        />
        <AppButton
          title="Skip for Now"
          variant="outline"
          disabled={loading}
          accessibilityLabel="Skip Vehicle Info"
          onPress={() => navigation.navigate('MedicalProfile')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    color: colors.text,
    ...typography.body,
  },
  platePreview: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    backgroundColor: colors.primary,
    gap: spacing.sm,
  },
  plateLabel: {
    color: '#D8E8FF',
    ...typography.caption,
    textTransform: 'uppercase',
  },
  plateText: {
    color: colors.surface,
    ...typography.h2,
  },
  form: {
    gap: spacing.lg,
  },
});
