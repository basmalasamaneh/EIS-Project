import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import {
  BellRing,
  Car,
  ClipboardCheck,
  Droplet,
  HeartPulse,
  IdCard,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionFeatureCard } from '../components/ActionFeatureCard';
import { AppButton } from '../components/AppButton';
import { AppFeedbackModal } from '../components/AppFeedbackModal';
import { EmergencyReadinessCard } from '../components/EmergencyReadinessCard';
import { FloatingEmergencyButton } from '../components/FloatingEmergencyButton';
import { GlassCard } from '../components/GlassCard';
import { InteractiveInfoRow } from '../components/InteractiveInfoRow';
import { StatusBadge } from '../components/StatusBadge';
import { sampleProfile } from '../data/mockData';
import { useAppSettings } from '../hooks/useAppSettings';
import { buildEmergencyAlertPayload, sendEmergencyAlert } from '../services/emergencyAlertApi';
import {
  getAuthToken,
  getEmergencyProfile,
  getLastAlertTime,
  saveLastAlertTime,
} from '../storage/storage';
import { radius, spacing, typography } from '../theme';
import { EmergencyProfile, RootStackParamList } from '../types';

type HomeModal =
  | 'confirm'
  | 'success'
  | 'invalid'
  | 'failure'
  | 'contact'
  | 'consent'
  | 'dashboard'
  | null;

export function HomeScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { colors, isRTL, t } = useAppSettings();
  const [storedProfile, setStoredProfile] = useState<EmergencyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [lastAlertStatus, setLastAlertStatus] = useState<string | null>(null);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<HomeModal>(null);

  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const rowDirection = isRTL ? 'row-reverse' : 'row';

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      setLoading(true);
      Promise.all([getEmergencyProfile(), getLastAlertTime()])
        .then(([profile, lastAlertTime]) => {
          if (mounted) {
            setStoredProfile(profile);
            setLastAlertStatus(lastAlertTime ? t('home.lastAlertSent') : null);
          }
        })
        .catch(() => {
          if (mounted) {
            setStoredProfile(null);
          }
        })
        .finally(() => {
          if (mounted) {
            setLoading(false);
          }
        });

      return () => {
        mounted = false;
      };
    }, [])
  );

  const displayProfile = storedProfile ?? sampleProfile;
  const profileStatus = useMemo(() => getProfileStatus(storedProfile), [storedProfile]);
  const alertReady = useMemo(() => canSendAlert(storedProfile), [storedProfile]);
  const completionPercentage = useMemo(() => {
    const completed = [profileStatus.medical, profileStatus.vehicle, profileStatus.consent].filter(Boolean).length;
    return Math.round((completed / 3) * 100);
  }, [profileStatus]);

  const openAlertConfirmation = () => {
    if (!alertReady) {
      setActiveModal('invalid');
      return;
    }

    setActiveModal('confirm');
  };

  const openEmergencyProfile = () => {
    navigation.navigate('MainTabs', { screen: 'EmergencyProfile' });
  };

  const openVehicle = () => {
    navigation.navigate('MainTabs', { screen: 'Vehicle' });
  };

  const sendAlert = async () => {
    if (!storedProfile || !alertReady) {
      setActiveModal('invalid');
      return;
    }

    try {
      setSending(true);
      setFailureMessage(null);
      const location = await getOptionalLocation();
      const token = await getAuthToken();
      const payload = buildEmergencyAlertPayload(storedProfile, location);
      await sendEmergencyAlert(payload, token);
      await saveLastAlertTime(new Date().toISOString());
      setLastAlertStatus(t('home.lastAlertSent'));
      setActiveModal('success');
    } catch (error) {
      setFailureMessage(error instanceof Error ? error.message : null);
      setActiveModal('failure');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View entering={FadeInDown.duration(360)}>
            <HomeHero profile={displayProfile} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(90).duration(360)} style={styles.overlap}>
            <EmergencyReadinessCard
              title={t('home.emergencyReadiness')}
              subtitle={`${t('home.readinessComplete')} ${completionPercentage}%`}
              percentage={completionPercentage}
              items={[
                {
                  key: 'vehicle',
                  title: t('home.vehicleLinked'),
                  description: t('home.vehicleLinkedDescription'),
                  completed: profileStatus.vehicle,
                  onPress: openVehicle,
                  icon: (
                    <Car
                      size={20}
                      color={profileStatus.vehicle ? colors.success : colors.warning}
                      strokeWidth={2.5}
                    />
                  ),
                },
                {
                  key: 'medical',
                  title: t('home.medicalProfile'),
                  description: t('home.medicalReadyDescription'),
                  completed: profileStatus.medical,
                  onPress: openEmergencyProfile,
                  icon: (
                    <HeartPulse
                      size={20}
                      color={profileStatus.medical ? colors.success : colors.warning}
                      strokeWidth={2.5}
                    />
                  ),
                },
                {
                  key: 'consent',
                  title: t('home.consent'),
                  description: t('home.consentReadyDescription'),
                  completed: profileStatus.consent,
                  onPress: () => setActiveModal('consent'),
                  icon: (
                    <ClipboardCheck
                      size={20}
                      color={profileStatus.consent ? colors.success : colors.warning}
                      strokeWidth={2.5}
                    />
                  ),
                },
              ]}
            />
          </Animated.View>

          {!storedProfile ? (
            <Animated.View entering={FadeInDown.delay(140).duration(340)}>
              <GlassCard
                style={[
                  styles.missingCard,
                  { borderColor: colors.warning, backgroundColor: colors.warningSoft },
                ]}
              >
                <View style={[styles.missingIcon, { backgroundColor: colors.card }]}>
                  <ShieldCheck size={24} color={colors.warning} strokeWidth={2.5} />
                </View>
                <View style={[styles.missingText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                  <Text style={[styles.missingTitle, { color: colors.text, textAlign, writingDirection }]}>
                    {t('home.missingTitle')}
                  </Text>
                  <Text style={[styles.missingBody, { color: colors.muted, textAlign, writingDirection }]}>
                    {t('home.missingBody')}
                  </Text>
                </View>
                <AppButton
                  title={t('home.completeProfile')}
                  accessibilityLabel={t('home.completeProfile')}
                  onPress={() => navigation.navigate('Register')}
                />
              </GlassCard>
            </Animated.View>
          ) : null}

          <Animated.View entering={FadeInDown.delay(180).duration(360)} style={styles.section}>
            <SectionHeader title={t('home.essentialInfo')} subtitle={t('home.essentialInfoSubtitle')} />
            <View style={styles.infoRows}>
              <InteractiveInfoRow
                title={t('home.driverName')}
                value={displayProfile.user.fullName}
                description={t('profile.driverCardSubtitle')}
                badgeLabel={profileStatus.consent ? t('common.completed') : undefined}
                badgeVariant="success"
                accentColor={colors.secondary}
                accentBackground={colors.blueSoft}
                icon={<UserRound size={21} color={colors.secondary} strokeWidth={2.5} />}
                onPress={openEmergencyProfile}
              />
              <InteractiveInfoRow
                title={t('home.plateNumber')}
                value={displayProfile.vehicle.plateNumber}
                description={t('home.vehicleLinkedDescription')}
                badgeLabel={profileStatus.vehicle ? t('common.completed') : t('common.needsCompletion')}
                badgeVariant={profileStatus.vehicle ? 'success' : 'warning'}
                accentColor={colors.secondary}
                accentBackground={colors.blueSoft}
                icon={<IdCard size={21} color={colors.secondary} strokeWidth={2.5} />}
                onPress={openVehicle}
              />
              <InteractiveInfoRow
                title={t('home.bloodType')}
                value={displayProfile.medicalProfile.bloodType}
                description={t('home.medicalReadyDescription')}
                badgeLabel={profileStatus.medical ? t('common.completed') : t('common.needsCompletion')}
                badgeVariant={profileStatus.medical ? 'success' : 'warning'}
                accentColor={colors.emergency}
                accentBackground={colors.emergencySoft}
                icon={<Droplet size={21} color={colors.emergency} strokeWidth={2.5} />}
                onPress={openEmergencyProfile}
              />
              <InteractiveInfoRow
                title={t('home.emergencyContact')}
                value={displayProfile.emergencyContact.contactName}
                description={t('home.contactDetailsMessage')}
                badgeLabel={displayProfile.emergencyContact.contactPhone ? t('common.completed') : t('common.needsCompletion')}
                badgeVariant={displayProfile.emergencyContact.contactPhone ? 'success' : 'warning'}
                accentColor={colors.success}
                accentBackground={colors.successSoft}
                icon={<PhoneCall size={21} color={colors.success} strokeWidth={2.5} />}
                onPress={() => setActiveModal('contact')}
              />
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(260).duration(360)} style={styles.section}>
            <SectionHeader title={t('home.actionCardsTitle')} subtitle={t('home.alertMicrocopy')} />
            <View style={styles.actionCards}>
              <ActionFeatureCard
                title={t('home.medicalProfile')}
                subtitle={t('home.medicalActionSubtitle')}
                badgeLabel={profileStatus.medical ? t('common.completed') : t('common.needsCompletion')}
                badgeVariant={profileStatus.medical ? 'success' : 'warning'}
                accentColor={colors.emergency}
                accentBackground={colors.emergencySoft}
                icon={<HeartPulse size={25} color={colors.emergency} strokeWidth={2.6} />}
                onPress={openEmergencyProfile}
              />
              <ActionFeatureCard
                title={t('home.vehicleData')}
                subtitle={t('home.vehicleActionSubtitle')}
                badgeLabel={profileStatus.vehicle ? t('common.completed') : t('common.needsCompletion')}
                badgeVariant={profileStatus.vehicle ? 'success' : 'warning'}
                accentColor={colors.secondary}
                accentBackground={colors.blueSoft}
                icon={<Car size={25} color={colors.secondary} strokeWidth={2.6} />}
                onPress={openVehicle}
              />
              <ActionFeatureCard
                title={t('chatbot.title')}
                subtitle={t('home.aiAssistantSubtitle')}
                badgeLabel={t('common.demoMode')}
                badgeVariant="info"
                accentColor={colors.accent}
                accentBackground={colors.tealSoft}
                icon={<MessageCircle size={25} color={colors.accent} strokeWidth={2.6} />}
                onPress={() => navigation.navigate('MainTabs', { screen: 'Chatbot' })}
              />
              <ActionFeatureCard
                title={t('profile.privacyConsent')}
                subtitle={t('home.consentActionSubtitle')}
                badgeLabel={profileStatus.consent ? t('common.accepted') : t('common.notAccepted')}
                badgeVariant={profileStatus.consent ? 'success' : 'warning'}
                accentColor={colors.success}
                accentBackground={colors.successSoft}
                icon={<ShieldCheck size={25} color={colors.success} strokeWidth={2.6} />}
                onPress={() => setActiveModal('consent')}
              />
              <ActionFeatureCard
                title={t('home.dashboard')}
                subtitle={lastAlertStatus ?? t('home.noAlertYet')}
                badgeLabel={lastAlertStatus ? t('common.completed') : t('common.demoMode')}
                badgeVariant={lastAlertStatus ? 'success' : 'neutral'}
                accentColor={colors.accent}
                accentBackground={colors.tealSoft}
                icon={<BellRing size={25} color={colors.accent} strokeWidth={2.6} />}
                onPress={() => setActiveModal('dashboard')}
              />
              <ActionFeatureCard
                title={t('citizenReport.title')}
                subtitle={t('citizenReport.subtitle')}
                badgeLabel={t('citizenReport.submit')}
                badgeVariant="neutral"
                accentColor={colors.warning}
                accentBackground={colors.warningSoft}
                icon={<ShieldCheck size={25} color={colors.warning} strokeWidth={2.6} />}
                onPress={() => navigation.navigate('CitizenAccidentReport')}
              />
            </View>
          </Animated.View>

          <View style={styles.bottomSpacer} />
        </ScrollView>

        <FloatingEmergencyButton loading={sending || loading} onPress={openAlertConfirmation} />
      </View>

      <AppFeedbackModal
        visible={activeModal === 'confirm'}
        type="warning"
        title={t('home.sendAlertTitle')}
        message={t('home.sendAlertMessage')}
        primaryActionLabel={t('home.sendAlert')}
        secondaryActionLabel={t('common.cancel')}
        loadingLabel={t('home.sendingAlert')}
        loading={sending}
        onPrimaryAction={sendAlert}
        onSecondaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'invalid'}
        type="warning"
        title={t('home.incompleteTitle')}
        message={t('home.incompleteMessage')}
        primaryActionLabel={t('home.completeProfile')}
        secondaryActionLabel={t('common.close')}
        onPrimaryAction={() => {
          setActiveModal(null);
          navigation.navigate('Register');
        }}
        onSecondaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'success'}
        type="success"
        title={t('home.alertSuccessTitle')}
        message={t('home.alertSuccessMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'failure'}
        type="error"
        title={t('home.alertFailureTitle')}
        message={failureMessage ? `${t('home.alertFailureMessage')}\n${failureMessage}` : t('home.alertFailureMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'contact'}
        type="info"
        title={t('home.contactDetailsTitle')}
        message={t('home.contactDetailsMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.detailList}>
          <DetailLine label={t('profile.name')} value={displayProfile.emergencyContact.contactName} />
          <DetailLine label={t('profile.phoneNumber')} value={displayProfile.emergencyContact.contactPhone} />
          <DetailLine label={t('profile.relationship')} value={displayProfile.emergencyContact.relationship} />
        </View>
      </AppFeedbackModal>
      <AppFeedbackModal
        visible={activeModal === 'consent'}
        type={profileStatus.consent ? 'success' : 'warning'}
        title={t('home.consentDetailsTitle')}
        message={t('home.consentDetailsMessage')}
        primaryActionLabel={profileStatus.consent ? t('common.done') : t('home.completeProfile')}
        secondaryActionLabel={profileStatus.consent ? undefined : t('common.close')}
        onPrimaryAction={() => {
          if (!profileStatus.consent) {
            setActiveModal(null);
            navigation.navigate('Register');
            return;
          }

          setActiveModal(null);
        }}
        onSecondaryAction={profileStatus.consent ? undefined : () => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.detailList}>
          <DetailLine
            label={t('profile.consentStatus')}
            value={displayProfile.consent.accepted ? t('common.accepted') : t('common.notAccepted')}
          />
          <DetailLine
            label={t('profile.consentDate')}
            value={
              displayProfile.consent.acceptedAt
                ? new Date(displayProfile.consent.acceptedAt).toLocaleString(isRTL ? 'ar-JO' : 'en-US')
                : t('common.notAdded')
            }
          />
        </View>
      </AppFeedbackModal>
      <AppFeedbackModal
        visible={activeModal === 'dashboard'}
        type="info"
        title={t('home.dashboardStatusTitle')}
        message={t('home.dashboardStatusMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.detailList}>
          <DetailLine label={t('home.dashboard')} value={lastAlertStatus ?? t('home.noAlertYet')} />
        </View>
      </AppFeedbackModal>
    </SafeAreaView>
  );

  function HomeHero({ profile }: { profile: EmergencyProfile }) {
    const greeting = `${t('home.greeting')}${isRTL ? '، ' : ', '}${profile.user.fullName || t('home.fallbackDriver')}`;

    return (
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.header}>
        <View style={[styles.decorCircle, styles.decorOne]} />
        <View style={[styles.decorCircle, styles.decorTwo]} />
        <View style={styles.gridLineOne} />
        <View style={styles.gridLineTwo} />

        <View style={styles.headerContent}>
          <View style={[styles.headerTop, { flexDirection: rowDirection }]}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{t('common.driverApp')}</Text>
            </View>
            <StatusBadge compact label={t('home.profileActive')} variant="success" />
          </View>

          <View style={[styles.greetingBlock, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <View style={styles.headerIcon}>
              <ShieldCheck size={28} color={colors.surface} strokeWidth={2.5} />
            </View>
            <Text numberOfLines={2} style={[styles.driverName, { textAlign, writingDirection }]}>
              {greeting}
            </Text>
            <Text style={[styles.headerSubtitle, { textAlign, writingDirection }]}>
              {t('home.subtitle')}
            </Text>
          </View>
        </View>
      </LinearGradient>
    );
  }

  function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
    return (
      <View style={[styles.sectionTitleWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
        <Text style={[styles.sectionTitle, { color: colors.text, textAlign, writingDirection }]}>
          {title}
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.muted, textAlign, writingDirection }]}>
          {subtitle}
        </Text>
      </View>
    );
  }

  function DetailLine({ label, value }: { label: string; value?: string }) {
    return (
      <View
        style={[
          styles.detailLine,
          {
            backgroundColor: colors.background,
            alignItems: isRTL ? 'flex-end' : 'flex-start',
          },
        ]}
      >
        <Text style={[styles.detailLabel, { color: colors.muted, textAlign, writingDirection }]}>
          {label}
        </Text>
        <Text style={[styles.detailValue, { color: colors.text, textAlign, writingDirection }]}>
          {value?.trim() ? value : t('common.notAdded')}
        </Text>
      </View>
    );
  }
}

function getProfileStatus(profile: EmergencyProfile | null) {
  return {
    medical: Boolean(
      profile?.medicalProfile.bloodType.trim() ||
        profile?.medicalProfile.chronicDiseases.length ||
        profile?.medicalProfile.medicalNotes.trim()
    ),
    vehicle: Boolean(profile?.vehicle.plateNumber.trim()),
    consent: Boolean(profile?.consent.accepted),
  };
}

function canSendAlert(profile: EmergencyProfile | null) {
  return Boolean(
    profile?.user.fullName.trim() &&
      profile.user.phoneNumber.trim() &&
      profile.vehicle.plateNumber.trim() &&
      profile.emergencyContact.contactName.trim() &&
      profile.emergencyContact.contactPhone.trim() &&
      profile.consent.accepted
  );
}

async function getOptionalLocation() {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return null;
    }

    const currentLocation = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: currentLocation.coords.latitude,
      longitude: currentLocation.coords.longitude,
    };
  } catch {
    return null;
  }
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  screen: {
    flex: 1,
    position: 'relative',
  },
  content: {
    paddingBottom: 245,
  },
  header: {
    minHeight: 292,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: 72,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: 'hidden',
  },
  headerContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  headerTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  badge: {
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  badgeText: {
    color: '#FFFFFF',
    ...typography.caption,
    letterSpacing: 0,
  },
  headerIcon: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    marginBottom: spacing.sm,
  },
  greetingBlock: {
    gap: spacing.xs,
  },
  driverName: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: '#EAF2FF',
    ...typography.body,
    fontSize: 16,
  },
  decorCircle: {
    position: 'absolute',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  decorOne: {
    width: 180,
    height: 180,
    left: -70,
    top: -44,
  },
  decorTwo: {
    width: 128,
    height: 128,
    right: -34,
    bottom: 12,
  },
  gridLineOne: {
    position: 'absolute',
    left: 30,
    right: 30,
    bottom: 82,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  gridLineTwo: {
    position: 'absolute',
    left: 80,
    bottom: 34,
    width: 1,
    height: 170,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  overlap: {
    marginTop: -54,
    paddingHorizontal: spacing.xl,
  },
  missingCard: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.xl,
    gap: spacing.md,
  },
  missingIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  missingText: {
    gap: spacing.xs,
  },
  missingTitle: {
    ...typography.label,
    fontSize: 16,
  },
  missingBody: {
    ...typography.caption,
    fontSize: 13,
  },
  section: {
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  sectionTitleWrap: {
    gap: spacing.xs,
  },
  sectionTitle: {
    ...typography.h3,
  },
  sectionSubtitle: {
    ...typography.caption,
    fontSize: 13,
  },
  infoRows: {
    gap: spacing.md,
  },
  actionCards: {
    gap: spacing.md,
  },
  detailList: {
    gap: spacing.sm,
  },
  detailLine: {
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  detailLabel: {
    ...typography.caption,
  },
  detailValue: {
    ...typography.label,
    fontSize: 15,
  },
  bottomSpacer: {
    height: 36,
  },
});
