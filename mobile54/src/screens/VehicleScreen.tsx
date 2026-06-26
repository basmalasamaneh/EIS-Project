import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarDays, Car, Gauge, IdCard, Palette, ShieldCheck } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { InteractiveInfoRow } from '../components/InteractiveInfoRow';
import { ProfileSectionCard } from '../components/ProfileSectionCard';
import { StatusBadge } from '../components/StatusBadge';
import { sampleProfile } from '../data/mockData';
import { useAppSettings } from '../hooks/useAppSettings';
import { getEmergencyProfile } from '../storage/storage';
import { radius, shadows, spacing, typography } from '../theme';
import { EmergencyProfile, RootStackParamList } from '../types';

export function VehicleScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { colors, isRTL, t } = useAppSettings();
  const [storedProfile, setStoredProfile] = useState<EmergencyProfile | null>(null);
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const rowDirection = isRTL ? 'row-reverse' : 'row';

  useFocusEffect(
    useCallback(() => {
      getEmergencyProfile().then(setStoredProfile).catch(() => setStoredProfile(null));
    }, [])
  );

  const profile = storedProfile ?? sampleProfile;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(320)}>
          <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.plateCard}>
            <View style={styles.plateDecor} />
            <View style={[styles.plateHeader, { flexDirection: rowDirection }]}>
              <View style={styles.plateIcon}>
                <Car size={28} color={colors.surface} strokeWidth={2.5} />
              </View>
              <View style={[styles.plateText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.plateLabel, { textAlign, writingDirection }]}>
                  {t('vehicle.registeredVehicle')}
                </Text>
                <Text style={[styles.plateNumber, { textAlign, writingDirection }]}>
                  {profile.vehicle.plateNumber || t('common.notAdded')}
                </Text>
              </View>
              <StatusBadge compact label={t('common.completed')} variant="success" />
            </View>
            <Text style={[styles.plateHint, { textAlign, writingDirection }]}>
              {t('vehicle.registeredVehicleSubtitle')}
            </Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(320)}>
          <ProfileSectionCard
            title={t('vehicle.vehicleInfo')}
            subtitle={t('home.vehicleLinkedDescription')}
            statusLabel={profile.vehicle.plateNumber ? t('common.completed') : t('common.needsCompletion')}
            statusVariant={profile.vehicle.plateNumber ? 'success' : 'warning'}
            actionLabel={t('vehicle.editVehicle')}
            onActionPress={() => navigation.navigate('EditSection', { section: 'vehicle' })}
            icon={<ShieldCheck size={22} color={colors.secondary} strokeWidth={2.5} />}
            accentBackground={colors.blueSoft}
            rows={[
              { label: t('vehicle.plateNumber'), value: profile.vehicle.plateNumber },
              { label: t('vehicle.vehicleType'), value: profile.vehicle.vehicleType },
              { label: t('vehicle.vehicleColor'), value: profile.vehicle.vehicleColor },
              { label: t('vehicle.manufacturingYear'), value: profile.vehicle.manufacturingYear },
            ]}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(170).duration(320)} style={styles.quickGrid}>
          <InteractiveInfoRow
            title={t('vehicle.plateNumber')}
            value={profile.vehicle.plateNumber}
            description={t('home.vehicleLinkedDescription')}
            badgeLabel={profile.vehicle.plateNumber ? t('common.completed') : t('common.needsCompletion')}
            badgeVariant={profile.vehicle.plateNumber ? 'success' : 'warning'}
            accentColor={colors.secondary}
            accentBackground={colors.blueSoft}
            icon={<IdCard size={21} color={colors.secondary} strokeWidth={2.5} />}
            onPress={() => navigation.navigate('EditSection', { section: 'vehicle' })}
          />
          <InteractiveInfoRow
            title={t('vehicle.vehicleType')}
            value={profile.vehicle.vehicleType}
            description={t('vehicle.linkedHint')}
            accentColor={colors.secondary}
            accentBackground={colors.blueSoft}
            icon={<Gauge size={21} color={colors.secondary} strokeWidth={2.5} />}
            onPress={() => navigation.navigate('EditSection', { section: 'vehicle' })}
          />
          <InteractiveInfoRow
            title={t('vehicle.vehicleColor')}
            value={profile.vehicle.vehicleColor}
            description={t('vehicle.linkedHint')}
            accentColor={colors.teal}
            accentBackground={colors.tealSoft}
            icon={<Palette size={21} color={colors.teal} strokeWidth={2.5} />}
            onPress={() => navigation.navigate('EditSection', { section: 'vehicle' })}
          />
          <InteractiveInfoRow
            title={t('vehicle.manufacturingYear')}
            value={profile.vehicle.manufacturingYear}
            description={t('vehicle.linkedHint')}
            accentColor={colors.success}
            accentBackground={colors.successSoft}
            icon={<CalendarDays size={21} color={colors.success} strokeWidth={2.5} />}
            onPress={() => navigation.navigate('EditSection', { section: 'vehicle' })}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(240).duration(320)}>
          <AppButton
            title={t('vehicle.editVehicle')}
            accessibilityLabel={t('vehicle.editVehicle')}
            icon={<Car size={19} color={colors.surface} strokeWidth={2.5} />}
            onPress={() => navigation.navigate('EditSection', { section: 'vehicle' })}
          />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );

}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: 120,
    gap: spacing.lg,
  },
  plateCard: {
    minHeight: 188,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    overflow: 'hidden',
    justifyContent: 'space-between',
    ...shadows.lg,
  },
  plateDecor: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: radius.pill,
    left: -72,
    top: -56,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  plateHeader: {
    alignItems: 'center',
    gap: spacing.md,
  },
  plateIcon: {
    width: 58,
    height: 58,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  plateText: {
    flex: 1,
    gap: spacing.xs,
  },
  plateLabel: {
    color: '#D8E8FF',
    ...typography.body,
  },
  plateNumber: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
  },
  plateHint: {
    color: '#EAF2FF',
    ...typography.caption,
    fontSize: 13,
  },
  quickGrid: {
    gap: spacing.md,
  },
});
