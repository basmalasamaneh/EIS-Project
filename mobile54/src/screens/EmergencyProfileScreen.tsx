import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  HeartPulse,
  Info,
  LockKeyhole,
  PhoneCall,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { GlassCard } from '../components/GlassCard';
import { ProfileSectionCard } from '../components/ProfileSectionCard';
import { StatusBadge } from '../components/StatusBadge';
import { sampleProfile } from '../data/mockData';
import { useAppSettings } from '../hooks/useAppSettings';
import { getEmergencyProfile } from '../storage/storage';
import { radius, shadows, spacing, typography } from '../theme';
import { EmergencyProfile, RootStackParamList } from '../types';

export function EmergencyProfileScreen() {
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
  const completed = Boolean(storedProfile?.profileCompleted);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View
          entering={FadeInDown.duration(320)}
          style={[
            styles.header,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              shadowColor: colors.shadow,
              flexDirection: rowDirection,
            },
          ]}
        >
          <View style={[styles.headerIcon, { backgroundColor: colors.blueSoft }]}>
            <ShieldCheck size={30} color={colors.secondary} strokeWidth={2.5} />
          </View>
          <View style={[styles.headerText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.title, { color: colors.text, textAlign, writingDirection }]}>
              {t('profile.title')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.muted, textAlign, writingDirection }]}>
              {t('profile.subtitle')}
            </Text>
          </View>
          <StatusBadge
            compact
            label={completed ? t('common.completed') : t('common.demoMode')}
            variant={completed ? 'success' : 'warning'}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(60).duration(320)}>
          <GlassCard style={styles.noticeCard}>
            <View style={[styles.noticeRow, { flexDirection: rowDirection }]}>
              <View style={[styles.noticeIcon, { backgroundColor: colors.blueSoft }]}>
                <Info size={22} color={colors.secondary} strokeWidth={2.5} />
              </View>
              <Text style={[styles.noticeText, { color: colors.muted, textAlign, writingDirection }]}>
                {t('profile.authorizedNotice')}
              </Text>
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(90).duration(320)}>
          <ProfileSectionCard
            title={t('profile.driverCard')}
            subtitle={t('profile.driverCardSubtitle')}
            statusLabel={profile.user.fullName ? t('common.completed') : t('common.needsCompletion')}
            statusVariant={profile.user.fullName ? 'success' : 'warning'}
            actionLabel={t('profile.editProfile')}
            onActionPress={() => navigation.navigate('EditSection', { section: 'driver' })}
            icon={<UserRound size={22} color={colors.secondary} strokeWidth={2.5} />}
            accentBackground={colors.blueSoft}
            rows={[
              { label: t('profile.name'), value: profile.user.fullName },
              { label: t('profile.phoneNumber'), value: profile.user.phoneNumber },
            ]}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(320)}>
          <ProfileSectionCard
            title={t('profile.medicalCard')}
            subtitle={t('profile.medicalCardSubtitle')}
            statusLabel={profile.medicalProfile.bloodType ? t('common.completed') : t('common.needsCompletion')}
            statusVariant={profile.medicalProfile.bloodType ? 'success' : 'warning'}
            actionLabel={t('profile.editProfile')}
            onActionPress={() => navigation.navigate('EditSection', { section: 'medical' })}
            icon={<HeartPulse size={22} color={colors.emergency} strokeWidth={2.5} />}
            accentBackground={colors.emergencySoft}
            rows={[
              { label: t('profile.bloodType'), value: profile.medicalProfile.bloodType },
              {
                label: t('profile.chronicDiseases'),
                value: profile.medicalProfile.chronicDiseases.join(isRTL ? '، ' : ', '),
              },
              { label: t('profile.drugAllergies'), value: profile.medicalProfile.drugAllergies },
              { label: t('profile.currentMedications'), value: profile.medicalProfile.currentMedications },
              { label: t('profile.medicalNotes'), value: profile.medicalProfile.medicalNotes },
            ]}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(210).duration(320)}>
          <ProfileSectionCard
            title={t('profile.emergencyContactCard')}
            subtitle={t('profile.contactCardSubtitle')}
            statusLabel={profile.emergencyContact.contactPhone ? t('common.completed') : t('common.needsCompletion')}
            statusVariant={profile.emergencyContact.contactPhone ? 'success' : 'warning'}
            actionLabel={t('profile.editProfile')}
            onActionPress={() => navigation.navigate('EditSection', { section: 'contact' })}
            icon={<PhoneCall size={22} color={colors.success} strokeWidth={2.5} />}
            accentBackground={colors.successSoft}
            rows={[
              { label: t('profile.name'), value: profile.emergencyContact.contactName },
              { label: t('profile.phoneNumber'), value: profile.emergencyContact.contactPhone },
              { label: t('profile.relationship'), value: profile.emergencyContact.relationship },
            ]}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(270).duration(320)}>
          <ProfileSectionCard
            title={t('profile.privacyCard')}
            subtitle={t('profile.privacyCardSubtitle')}
            statusLabel={profile.consent.accepted ? t('common.accepted') : t('common.notAccepted')}
            statusVariant={profile.consent.accepted ? 'success' : 'warning'}
            actionLabel={t('profile.editProfile')}
            onActionPress={() => navigation.navigate('EditSection', { section: 'consent' })}
            icon={<LockKeyhole size={22} color={colors.primary} strokeWidth={2.5} />}
            accentBackground={colors.primarySoft}
            rows={[
              {
                label: t('profile.consentStatus'),
                value: profile.consent.accepted ? t('common.accepted') : t('common.notAccepted'),
              },
              {
                label: t('profile.consentDate'),
                value: profile.consent.acceptedAt
                  ? new Date(profile.consent.acceptedAt).toLocaleString(isRTL ? 'ar-JO' : 'en-US')
                  : '',
              },
            ]}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(330).duration(320)}>
          <AppButton
            title={t('profile.editProfile')}
            accessibilityLabel={t('profile.editProfile')}
            icon={<ShieldCheck size={19} color={colors.surface} strokeWidth={2.5} />}
            onPress={() => navigation.navigate('EditSection', { section: 'driver' })}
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
  header: {
    minHeight: 118,
    borderRadius: radius.xxl,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.sm,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  noticeCard: {
    padding: spacing.lg,
  },
  noticeRow: {
    alignItems: 'center',
    gap: spacing.md,
  },
  noticeIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeText: {
    flex: 1,
    ...typography.body,
    fontSize: 14,
  },
  title: {
    ...typography.h2,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
  },
});
