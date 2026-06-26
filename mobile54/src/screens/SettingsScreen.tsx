import {
  CommonActions,
  NavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import {
  BellRing,
  Car,
  Database,
  FileJson,
  Info,
  Languages,
  LogOut,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
  UserRound,
  Wifi,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppFeedbackModal } from '../components/AppFeedbackModal';
import { PressableScale } from '../components/PressableScale';
import { SettingsItem } from '../components/SettingsItem';
import { useAppSettings } from '../hooks/useAppSettings';
import { clearLocalData, getEmergencyProfile, setLoggedIn } from '../storage/storage';
import { AppLanguage, AppThemeMode, radius, shadows, spacing, typography } from '../theme';
import { EmergencyProfile, RootStackParamList } from '../types';

type SettingsModal =
  | 'clearConfirm'
  | 'cleared'
  | 'restart'
  | 'logoutConfirm'
  | 'lastAlert'
  | 'connection'
  | 'consentDetails'
  | 'exportData'
  | 'resetConfirm'
  | 'resetDone'
  | null;

export function SettingsScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { colors, isRTL, language, setLanguage, themeMode, setThemeMode, t } = useAppSettings();
  const [profile, setProfile] = useState<EmergencyProfile | null>(null);
  const [activeModal, setActiveModal] = useState<SettingsModal>(null);
  const [clearing, setClearing] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [resetting, setResetting] = useState(false);
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const rowDirection = isRTL ? 'row-reverse' : 'row';

  useFocusEffect(
    useCallback(() => {
      getEmergencyProfile().then(setProfile).catch(() => setProfile(null));
    }, [])
  );

  const resetTo = (routeName: 'Splash' | 'Login') => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: routeName }],
      })
    );
  };

  const clearData = async () => {
    try {
      setClearing(true);
      await clearLocalData();
      setProfile(null);
      setActiveModal('cleared');
    } finally {
      setClearing(false);
    }
  };

  const logout = async () => {
    await setLoggedIn(false);
    resetTo('Login');
  };

  const resetApp = async () => {
    try {
      setResetting(true);
      await clearLocalData();
      await setLoggedIn(false);
      setProfile(null);
      setActiveModal('resetDone');
    } finally {
      setResetting(false);
    }
  };

  const testConnection = async () => {
    setActiveModal('connection');
    setTestingConnection(true);
    await new Promise((resolve) => setTimeout(resolve, 850));
    setTestingConnection(false);
  };

  const changeLanguage = async (nextLanguage: AppLanguage) => {
    const result = await setLanguage(nextLanguage);
    if (result.requiresRestart) {
      setActiveModal('restart');
    }
  };

  const changeTheme = async (nextThemeMode: AppThemeMode) => {
    await setThemeMode(nextThemeMode);
  };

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
              {t('settings.title')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.muted, textAlign, writingDirection }]}>
              {t('settings.subtitle')}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(70).duration(320)}>
          <GroupCard title={t('settings.accountProfileGroup')} icon={<UserRound size={20} color={colors.secondary} />}>
            <SettingsItem
              title={t('settings.viewEmergencyProfile')}
              subtitle={t('settings.viewEmergencyProfileSubtitle')}
              badgeLabel={profile?.profileCompleted ? t('common.completed') : t('common.demoMode')}
              badgeVariant={profile?.profileCompleted ? 'success' : 'neutral'}
              icon={<UserRound size={22} color={colors.secondary} strokeWidth={2.5} />}
              onPress={() => navigation.navigate('MainTabs', { screen: 'EmergencyProfile' })}
            />
            <SettingsItem
              title={t('settings.viewVehicleInfo')}
              subtitle={t('settings.viewVehicleInfoSubtitle')}
              badgeLabel={profile?.vehicle.plateNumber ? t('common.completed') : t('common.needsCompletion')}
              badgeVariant={profile?.vehicle.plateNumber ? 'success' : 'warning'}
              icon={<Car size={22} color={colors.secondary} strokeWidth={2.5} />}
              onPress={() => navigation.navigate('MainTabs', { screen: 'Vehicle' })}
            />
            <SettingsItem
              title={t('settings.logout')}
              subtitle={t('settings.logoutSubtitle')}
              icon={<LogOut size={22} color={colors.primary} strokeWidth={2.5} />}
              onPress={() => setActiveModal('logoutConfirm')}
            />
          </GroupCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(320)}>
          <GroupCard title={t('settings.appearanceLanguageGroup')} icon={<Languages size={20} color={colors.secondary} />}>
            <SettingSelector
              title={t('settings.language')}
              options={[
                { label: t('settings.arabic'), value: 'ar' },
                { label: t('settings.english'), value: 'en' },
              ]}
              activeValue={language}
              onSelect={(value) => changeLanguage(value as AppLanguage)}
            />
            <SettingSelector
              title={t('settings.theme')}
              options={[
                {
                  label: t('settings.lightMode'),
                  value: 'light',
                  icon: <Sun size={17} color={colors.secondary} strokeWidth={2.5} />,
                },
                {
                  label: t('settings.darkMode'),
                  value: 'dark',
                  icon: <Moon size={17} color={colors.secondary} strokeWidth={2.5} />,
                },
              ]}
              activeValue={themeMode}
              onSelect={(value) => changeTheme(value as AppThemeMode)}
            />
          </GroupCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(170).duration(320)}>
          <GroupCard title={t('settings.alertsEmergencyGroup')} icon={<BellRing size={20} color={colors.secondary} />}>
            <SettingsItem
              title={t('settings.lastAlert')}
              subtitle={t('settings.lastAlertSubtitle')}
              value={t('common.demoMode')}
              icon={<BellRing size={22} color={colors.secondary} strokeWidth={2.5} />}
              onPress={() => setActiveModal('lastAlert')}
            />
            <SettingsItem
              title={t('settings.testConnection')}
              subtitle={t('settings.testConnectionSubtitle')}
              loading={testingConnection}
              badgeLabel={testingConnection ? t('common.loading') : t('common.demoMode')}
              badgeVariant={testingConnection ? 'info' : 'neutral'}
              icon={<Wifi size={22} color={colors.success} strokeWidth={2.5} />}
              onPress={testConnection}
            />
          </GroupCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(220).duration(320)}>
          <GroupCard title={t('settings.privacyDataGroup')} icon={<Database size={20} color={colors.secondary} />}>
            <SettingsItem
              title={t('settings.consentDetails')}
              subtitle={t('settings.consentDetailsSubtitle')}
              badgeLabel={profile?.consent.accepted ? t('common.accepted') : t('common.notAccepted')}
              badgeVariant={profile?.consent.accepted ? 'success' : 'warning'}
              icon={<UserCheck size={22} color={profile?.consent.accepted ? colors.success : colors.warning} strokeWidth={2.5} />}
              onPress={() => setActiveModal('consentDetails')}
            />
            <SettingsItem
              title={t('settings.exportMyData')}
              subtitle={t('settings.exportMyDataSubtitle')}
              icon={<FileJson size={22} color={colors.primary} strokeWidth={2.5} />}
              onPress={() => setActiveModal('exportData')}
            />
            <SettingsItem
              title={t('settings.clearLocalData')}
              subtitle={t('settings.clearLocalDataSubtitle')}
              danger
              loading={clearing}
              icon={<Trash2 size={22} color={colors.emergency} strokeWidth={2.5} />}
              onPress={() => setActiveModal('clearConfirm')}
            />
            <SettingsItem
              title={t('settings.resetApp')}
              subtitle={t('settings.resetAppSubtitle')}
              danger
              loading={resetting}
              icon={<RotateCcw size={22} color={colors.emergency} strokeWidth={2.5} />}
              onPress={() => setActiveModal('resetConfirm')}
            />
          </GroupCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(270).duration(320)}>
          <GroupCard title={t('settings.aboutSystemGroup')} icon={<Info size={20} color={colors.secondary} />}>
            <InfoRow label={t('settings.appName')} value={t('common.appName')} />
            <InfoRow label={t('settings.version')} value={t('common.version')} />
          </GroupCard>
        </Animated.View>
      </ScrollView>

      <AppFeedbackModal
        visible={activeModal === 'clearConfirm'}
        type="warning"
        title={t('settings.clearTitle')}
        message={t('settings.clearMessage')}
        primaryActionLabel={t('settings.clearLocalData')}
        secondaryActionLabel={t('common.cancel')}
        loadingLabel={t('settings.clearing')}
        loading={clearing}
        onPrimaryAction={clearData}
        onSecondaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'cleared'}
        type="success"
        title={t('settings.clearedTitle')}
        message={t('settings.clearedMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => {
          setActiveModal(null);
          resetTo('Splash');
        }}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'restart'}
        type="warning"
        title={t('settings.restartTitle')}
        message={t('settings.restartMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'logoutConfirm'}
        type="warning"
        title={t('settings.logoutTitle')}
        message={t('settings.logoutMessage')}
        primaryActionLabel={t('settings.logout')}
        secondaryActionLabel={t('common.cancel')}
        onPrimaryAction={logout}
        onSecondaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'lastAlert'}
        type="info"
        title={t('settings.lastAlertTitle')}
        message={t('settings.lastAlertMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'connection'}
        type="success"
        title={testingConnection ? t('settings.testConnection') : t('settings.connectionSuccessTitle')}
        message={testingConnection ? t('settings.testingConnection') : t('settings.connectionSuccessMessage')}
        primaryActionLabel={t('common.done')}
        loadingLabel={t('settings.testingConnection')}
        loading={testingConnection}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'consentDetails'}
        type={profile?.consent.accepted ? 'success' : 'warning'}
        title={t('settings.consentDetails')}
        message={profile?.consent.accepted ? t('settings.privacyAccepted') : t('settings.privacyMissing')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.exportList}>
          <ExportLine
            label={t('profile.consentStatus')}
            value={profile?.consent.accepted ? t('common.accepted') : t('common.notAccepted')}
          />
          <ExportLine
            label={t('profile.consentDate')}
            value={
              profile?.consent.acceptedAt
                ? new Date(profile.consent.acceptedAt).toLocaleString(isRTL ? 'ar-JO' : 'en-US')
                : t('common.notAdded')
            }
          />
        </View>
      </AppFeedbackModal>
      <AppFeedbackModal
        visible={activeModal === 'exportData'}
        type="info"
        title={t('settings.exportTitle')}
        message={profile ? t('settings.exportMyDataSubtitle') : t('settings.noProfileData')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        {profile ? (
          <View style={styles.exportList}>
            <ExportLine label={t('profile.name')} value={profile.user.fullName} />
            <ExportLine label={t('profile.phoneNumber')} value={profile.user.phoneNumber} />
            <ExportLine label={t('vehicle.plateNumber')} value={profile.vehicle.plateNumber} />
            <ExportLine label={t('profile.bloodType')} value={profile.medicalProfile.bloodType} />
            <ExportLine label={t('profile.emergencyContact')} value={profile.emergencyContact.contactName} />
            <ExportLine
              label={t('profile.consentStatus')}
              value={profile.consent.accepted ? t('common.accepted') : t('common.notAccepted')}
            />
          </View>
        ) : null}
      </AppFeedbackModal>
      <AppFeedbackModal
        visible={activeModal === 'resetConfirm'}
        type="error"
        title={t('settings.resetTitle')}
        message={t('settings.resetMessage')}
        primaryActionLabel={t('settings.resetApp')}
        secondaryActionLabel={t('common.cancel')}
        loadingLabel={t('settings.clearing')}
        loading={resetting}
        onPrimaryAction={resetApp}
        onSecondaryAction={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppFeedbackModal
        visible={activeModal === 'resetDone'}
        type="success"
        title={t('settings.resetDoneTitle')}
        message={t('settings.resetDoneMessage')}
        primaryActionLabel={t('common.done')}
        onPrimaryAction={() => {
          setActiveModal(null);
          resetTo('Splash');
        }}
        onClose={() => setActiveModal(null)}
      />
    </SafeAreaView>
  );

  function GroupCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
    return (
      <View
        style={[
          styles.group,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            shadowColor: colors.shadow,
          },
        ]}
      >
        <View style={[styles.groupHeader, { flexDirection: rowDirection }]}>
          <View style={[styles.groupIcon, { backgroundColor: colors.blueSoft }]}>{icon}</View>
          <Text style={[styles.groupTitle, { color: colors.text, textAlign, writingDirection }]}>
            {title}
          </Text>
        </View>
        <View style={styles.groupBody}>{children}</View>
      </View>
    );
  }

  function InfoRow({ label, value }: { label: string; value: string }) {
    return (
      <View
        style={[
          styles.infoRow,
          {
            backgroundColor: colors.background,
            alignItems: isRTL ? 'flex-end' : 'flex-start',
          },
        ]}
      >
        <Text style={[styles.infoValue, { color: colors.text, textAlign, writingDirection }]}>
          {value}
        </Text>
        <Text style={[styles.infoLabel, { color: colors.muted, textAlign, writingDirection }]}>
          {label}
        </Text>
      </View>
    );
  }

  function SettingSelector({
    title,
    options,
    activeValue,
    onSelect,
  }: {
    title: string;
    options: { label: string; value: string; icon?: React.ReactNode }[];
    activeValue: string;
    onSelect: (value: string) => void;
  }) {
    return (
      <View style={styles.selectorBlock}>
        <Text style={[styles.selectorTitle, { color: colors.muted, textAlign, writingDirection }]}>
          {title}
        </Text>
        <View style={[styles.segmented, { flexDirection: rowDirection, backgroundColor: colors.background }]}>
          {options.map((option) => {
            const active = option.value === activeValue;

            return (
              <PressableScale
                key={option.value}
                style={[
                  styles.segmentOption,
                  active && { backgroundColor: colors.blueSoft, borderColor: colors.secondary },
                ]}
                onPress={() => onSelect(option.value)}
                accessibilityLabel={option.label}
              >
                <View style={[styles.segmentInner, { flexDirection: rowDirection }]}>
                  {option.icon}
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: active ? colors.secondary : colors.muted,
                        writingDirection,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </View>
              </PressableScale>
            );
          })}
        </View>
      </View>
    );
  }

  function ExportLine({ label, value }: { label: string; value?: string }) {
    return (
      <View
        style={[
          styles.exportLine,
          {
            backgroundColor: colors.background,
            alignItems: isRTL ? 'flex-end' : 'flex-start',
          },
        ]}
      >
        <Text style={[styles.exportLabel, { color: colors.muted, textAlign, writingDirection }]}>
          {label}
        </Text>
        <Text style={[styles.exportValue, { color: colors.text, textAlign, writingDirection }]}>
          {value?.trim() ? value : t('common.notAdded')}
        </Text>
      </View>
    );
  }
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
  title: {
    ...typography.h2,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
  },
  group: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.sm,
  },
  groupHeader: {
    alignItems: 'center',
    gap: spacing.md,
  },
  groupIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupTitle: {
    flex: 1,
    ...typography.h3,
    fontSize: 18,
  },
  groupBody: {
    gap: spacing.md,
  },
  selectorBlock: {
    gap: spacing.sm,
  },
  selectorTitle: {
    ...typography.caption,
    fontSize: 13,
  },
  segmented: {
    borderRadius: radius.lg,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  segmentOption: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentInner: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  segmentText: {
    ...typography.label,
    fontSize: 13,
    textAlign: 'center',
  },
  infoRow: {
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  infoLabel: {
    ...typography.caption,
  },
  infoValue: {
    ...typography.label,
    fontSize: 15,
  },
  exportList: {
    gap: spacing.sm,
  },
  exportLine: {
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  exportLabel: {
    ...typography.caption,
  },
  exportValue: {
    ...typography.label,
    fontSize: 15,
  },
});
