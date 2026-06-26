import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import {
  BadgeCheck,
  Car,
  CheckCircle2,
  Cloud,
  Globe2,
  HeartPulse,
  HelpCircle,
  KeyRound,
  MapPin,
  Phone,
  ScanLine,
  ShieldCheck,
  UserCircle,
  X,
} from 'lucide-react-native';
import { ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppInput } from '../components/AppInput';
import { AppModal } from '../components/AppModal';
import { PressableScale } from '../components/PressableScale';
import { useAppSettings } from '../hooks/useAppSettings';
import { hasBackendUrl, loginDriver } from '../services/mobileBackendApi';
import { EmergencyCenter, getMockEmergencyCenters } from '../services/mockEmergencyCentersService';
import { mockLoginWithFallback } from '../services/mockLoginService';
import {
  getMockWeather,
  MedicalVerificationResult,
  MockWeather,
  verifyMedicalProfile,
  verifyVehicleRegistration,
  VehicleVerificationResult,
} from '../services/mockVerificationService';
import { getEmergencyProfile, saveEmergencyProfile, setLoggedIn } from '../storage/storage';
import { AppLanguage, radius, shadows } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

type LoginErrors = {
  phoneNumber?: string;
  password?: string;
  form?: string;
};

type UtilityModal =
  | 'language'
  | 'languageResult'
  | 'languageRestart'
  | 'weather'
  | 'vehicleVerify'
  | 'medicalVerify'
  | 'help'
  | 'loginNotice'
  | 'centers'
  | null;

export function LoginScreen({ navigation }: Props) {
  const { colors, isRTL, language, setLanguage, t } = useAppSettings();
  const { width } = useWindowDimensions();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [loading, setLoading] = useState(false);
  const [loginVisible, setLoginVisible] = useState(false);

  const [activeModal, setActiveModal] = useState<UtilityModal>(null);
  const [languageMessage, setLanguageMessage] = useState('');
  const [weather, setWeather] = useState<MockWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleLoading, setVehicleLoading] = useState(false);
  const [vehicleResult, setVehicleResult] = useState<VehicleVerificationResult | null>(null);
  const [medicalLoading, setMedicalLoading] = useState(false);
  const [medicalResult, setMedicalResult] = useState<MedicalVerificationResult | null>(null);
  const [centersLoading, setCentersLoading] = useState(false);
  const [centers, setCenters] = useState<EmergencyCenter[]>([]);

  const compact = width < 360;
  const rowDirection = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';
  const mainTitle = language === 'ar' ? t('auth.titleArabic') : t('auth.titleEnglish');
  const languageLabel = language === 'en' ? 'Language' : t('auth.chooseLanguage');
  const centersBottomLabel = language === 'en' ? t('auth.centersShort') : t('auth.emergencyCenters');

  const resetToHome = () => {
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] });
  };

  const validate = () => {
    const nextErrors: LoginErrors = {};

    if (!phoneNumber.trim()) {
      nextErrors.phoneNumber = t('auth.phoneRequired');
    }

    if (!password.trim()) {
      nextErrors.password = t('auth.passwordRequired');
    }

    if (nextErrors.phoneNumber || nextErrors.password) {
      nextErrors.form = t('auth.formRequired');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const login = async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      return;
    }

    try {
      setLoading(true);
      Haptics.selectionAsync().catch(() => undefined);
      if (hasBackendUrl()) {
        const profile = await loginDriver(phoneNumber.trim(), password);
        await saveEmergencyProfile(profile);
        await setLoggedIn(true);
      } else {
        await mockLoginWithFallback();
      }
      resetToHome();
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : t('auth.invalidCredentials'),
      });
    } finally {
      setLoading(false);
    }
  };

  const selectLanguage = async (nextLanguage: AppLanguage) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    const result = await setLanguage(nextLanguage);
    setLanguageMessage(
      nextLanguage === 'ar' ? t('auth.languageArabicSelected') : t('auth.languageEnglishSelected')
    );
    setActiveModal(result.requiresRestart ? 'languageRestart' : 'languageResult');
  };

  const openWeather = async () => {
    setActiveModal('weather');
    setWeatherLoading(true);
    setWeather(null);

    try {
      setWeather(await getMockWeather());
    } finally {
      setWeatherLoading(false);
    }
  };

  const runVehicleVerification = async () => {
    setVehicleLoading(true);

    try {
      setVehicleResult(await verifyVehicleRegistration(vehiclePlate));
    } finally {
      setVehicleLoading(false);
    }
  };

  const runMedicalVerification = async () => {
    setMedicalLoading(true);

    try {
      const profile = await getEmergencyProfile();
      setMedicalResult(await verifyMedicalProfile(profile));
    } finally {
      setMedicalLoading(false);
    }
  };

  const openEmergencyCenters = async () => {
    setActiveModal('centers');
    setCentersLoading(true);
    setCenters([]);

    try {
      setCenters(await getMockEmergencyCenters());
    } finally {
      setCentersLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.card }]}>
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            backgroundColor: colors.card,
            paddingHorizontal: compact ? 18 : 24,
          },
        ]}
      >
        <View style={styles.content}>
          <View style={[styles.topRow, { flexDirection: rowDirection }]}>
            <TopAction
              label={t('auth.weather')}
              onPress={openWeather}
              icon={<Cloud size={18} color={colors.text} strokeWidth={2.3} />}
            />
            <TopAction
              label={languageLabel}
              onPress={() => setActiveModal('language')}
              icon={<Globe2 size={18} color={colors.text} strokeWidth={2.3} />}
            />
          </View>

          <View style={styles.brandArea}>
            <Animated.View
              entering={ZoomIn.delay(120).springify().damping(13)}
              style={[
                styles.logoShell,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  shadowColor: colors.shadow,
                },
              ]}
            >
              <ShieldCheck size={45} color={colors.secondary} strokeWidth={2.4} />
              <View style={[styles.logoBadge, { backgroundColor: colors.tealSoft }]}>
                <Car size={16} color={colors.accent} strokeWidth={2.5} />
              </View>
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(230).duration(420)} style={styles.brandText}>
              <Text
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1}
                numberOfLines={2}
                style={[
                  styles.mainTitle,
                  {
                    color: colors.text,
                    fontSize: language === 'ar' ? 28 : 26,
                    lineHeight: language === 'ar' ? 36 : 32,
                    writingDirection,
                  },
                ]}
              >
                {mainTitle}
              </Text>
              <Text style={[styles.appName, { color: colors.muted }]}>{t('common.driverApp')}</Text>
            </Animated.View>
          </View>

          <Animated.View entering={FadeInDown.delay(360).duration(380)} style={styles.actions}>
            <LargeButton
              title={t('auth.login')}
              variant="primary"
              icon={<UserCircle size={25} color={colors.surface} strokeWidth={2.4} />}
              onPress={() => setLoginVisible(true)}
              accessibilityLabel={t('auth.login')}
            />
            <LargeButton
              title={t('auth.createAccount')}
              variant="outline"
              onPress={() => navigation.navigate('Register')}
              accessibilityLabel={t('auth.createAccount')}
            />

            <View
              style={[
                styles.cardsRow,
                {
                  flexDirection: compact ? 'column' : rowDirection,
                  gap: compact ? 12 : 14,
                },
              ]}
            >
              <VerificationCard
                title={t('auth.verifyMedicalProfile')}
                stacked={compact}
                onPress={() => {
                  setMedicalResult(null);
                  setActiveModal('medicalVerify');
                }}
                icon={<HeartPulse size={28} color={colors.secondary} strokeWidth={2.5} />}
              />
              <VerificationCard
                title={t('auth.verifyVehicleData')}
                stacked={compact}
                onPress={() => {
                  setVehicleResult(null);
                  setActiveModal('vehicleVerify');
                }}
                icon={<BadgeCheck size={28} color={colors.secondary} strokeWidth={2.5} />}
              />
            </View>
          </Animated.View>
        </View>

        <View style={[styles.bottomNav, { flexDirection: rowDirection }]}>
          <BottomNavItem
            label={t('auth.help')}
            onPress={() => setActiveModal('help')}
            icon={<HelpCircle size={24} color={colors.muted} strokeWidth={2.2} />}
          />
          <BottomNavItem
            active
            label={t('auth.login')}
            onPress={() => setActiveModal('loginNotice')}
            icon={<UserCircle size={24} color={colors.secondary} strokeWidth={2.4} />}
          />
          <BottomNavItem
            label={centersBottomLabel}
            onPress={openEmergencyCenters}
            icon={<MapPin size={24} color={colors.muted} strokeWidth={2.2} />}
          />
        </View>
      </ScrollView>

      <Modal visible={loginVisible} transparent animationType="fade" onRequestClose={() => setLoginVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <PressableScale style={styles.modalBackdrop} haptic={false} onPress={() => setLoginVisible(false)}>
            <View style={styles.modalBackdropFill} />
          </PressableScale>
          <Animated.View
            entering={FadeInDown.duration(240)}
            style={[
              styles.loginSheet,
              {
                backgroundColor: colors.card,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={[styles.sheetHeader, { flexDirection: rowDirection }]}>
              <View style={[styles.sheetIcon, { backgroundColor: colors.blueSoft }]}>
                <ShieldCheck size={26} color={colors.secondary} strokeWidth={2.4} />
              </View>
              <View style={[styles.sheetTitleWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.sheetTitle, { color: colors.text, writingDirection }]}>
                  {t('auth.login')}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.muted, writingDirection }]}>
                  {t('auth.loginSubtitle')}
                </Text>
              </View>
              <PressableScale
                style={[styles.closeButton, { backgroundColor: colors.background }]}
                onPress={() => setLoginVisible(false)}
                accessibilityLabel={t('common.close')}
              >
                <View style={styles.closeButtonInner}>
                  <X size={20} color={colors.muted} strokeWidth={2.5} />
                </View>
              </PressableScale>
            </View>

            {errors.form ? (
              <Text
                style={[
                  styles.formError,
                  {
                    color: colors.emergency,
                    backgroundColor: colors.emergencySoft,
                    textAlign,
                    writingDirection,
                  },
                ]}
              >
                {errors.form}
              </Text>
            ) : null}

            <View style={styles.form}>
              <AppInput
                label={t('auth.phoneNumber')}
                placeholder="0791234567"
                keyboardType="phone-pad"
                value={phoneNumber}
                error={errors.phoneNumber}
                icon={<Phone size={18} color={colors.muted} strokeWidth={2.4} />}
                onChangeText={(value) => {
                  setPhoneNumber(value);
                  if (errors.phoneNumber || errors.form) {
                    setErrors((current) => ({ ...current, phoneNumber: undefined, form: undefined }));
                  }
                }}
              />
              <AppInput
                label={t('auth.password')}
                placeholder={t('auth.enterPassword')}
                secureTextEntry
                value={password}
                error={errors.password}
                icon={<KeyRound size={18} color={colors.muted} strokeWidth={2.4} />}
                onChangeText={(value) => {
                  setPassword(value);
                  if (errors.password || errors.form) {
                    setErrors((current) => ({ ...current, password: undefined, form: undefined }));
                  }
                }}
              />
            </View>

            <LargeButton
              title={t('auth.loginButton')}
              variant="primary"
              loading={loading}
              icon={<ScanLine size={24} color={colors.surface} strokeWidth={2.5} />}
              onPress={login}
              accessibilityLabel={t('auth.loginButton')}
            />
            <Text style={[styles.demoText, { color: colors.muted, writingDirection }]}>
              {t('auth.demoFooter')}
            </Text>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>

      <AppModal
        visible={activeModal === 'language'}
        variant="info"
        title={t('auth.chooseLanguage')}
        message={t('settings.language')}
        primaryLabel={t('settings.arabic')}
        secondaryLabel={t('settings.english')}
        onPrimary={() => selectLanguage('ar')}
        onSecondary={() => selectLanguage('en')}
        onClose={() => setActiveModal(null)}
      />
      <AppModal
        visible={activeModal === 'languageResult'}
        variant="success"
        title={t('auth.languageChangedTitle')}
        message={languageMessage || (language === 'ar' ? t('auth.languageArabicSelected') : t('auth.languageEnglishSelected'))}
        primaryLabel={t('common.done')}
        onPrimary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppModal
        visible={activeModal === 'languageRestart'}
        variant="warning"
        title={t('settings.restartTitle')}
        message={t('settings.restartMessage')}
        primaryLabel={t('common.done')}
        onPrimary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppModal
        visible={activeModal === 'weather'}
        variant="info"
        title={t('auth.weatherToday')}
        message={weatherLoading ? t('auth.weatherLoading') : t('auth.weatherDrivingGood')}
        primaryLabel={t('common.close')}
        loading={weatherLoading}
        loadingLabel={t('common.loading')}
        onPrimary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        {weather ? (
          <View style={[styles.resultCard, { backgroundColor: colors.blueSoft }]}>
            <Text style={[styles.resultTitle, { color: colors.text, textAlign, writingDirection }]}>
              {t('auth.amman')} - {weather.temperature}
            </Text>
            <Text style={[styles.resultText, { color: colors.muted, textAlign, writingDirection }]}>
              {t('auth.weatherDrivingGood')}
            </Text>
          </View>
        ) : null}
      </AppModal>
      <AppModal
        visible={activeModal === 'vehicleVerify'}
        variant={vehicleResult?.registered === false ? 'warning' : 'info'}
        title={t('auth.verifyVehicleData')}
        message={t('auth.vehicleVerifyMessage')}
        primaryLabel={t('auth.verify')}
        secondaryLabel={t('common.close')}
        loading={vehicleLoading}
        loadingLabel={t('common.loading')}
        onPrimary={runVehicleVerification}
        onSecondary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        <AppInput
          label={t('auth.plateNumber')}
          placeholder="12-34567"
          value={vehiclePlate}
          onChangeText={(value) => {
            setVehiclePlate(value);
            setVehicleResult(null);
          }}
          icon={<Car size={18} color={colors.muted} strokeWidth={2.4} />}
        />
        {vehicleResult ? (
          <ResultBox
            success={vehicleResult.registered}
            message={vehicleResult.registered ? t('auth.vehicleRegistered') : t('auth.enterPlateFirst')}
          />
        ) : null}
      </AppModal>
      <AppModal
        visible={activeModal === 'medicalVerify'}
        variant={medicalResult?.complete === false ? 'warning' : 'info'}
        title={t('auth.verifyMedicalProfile')}
        message={t('auth.medicalVerifyMessage')}
        primaryLabel={t('auth.verifyNow')}
        secondaryLabel={t('common.close')}
        loading={medicalLoading}
        loadingLabel={t('common.loading')}
        onPrimary={runMedicalVerification}
        onSecondary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        {medicalResult ? (
          <ResultBox
            success={medicalResult.complete}
            message={medicalResult.complete ? t('auth.medicalComplete') : t('auth.medicalIncomplete')}
          />
        ) : (
          <Text style={[styles.modalHint, { color: colors.muted, textAlign, writingDirection }]}>
            {t('auth.medicalVerifyHint')}
          </Text>
        )}
      </AppModal>
      <AppModal
        visible={activeModal === 'help'}
        variant="info"
        title={t('auth.helpTitle')}
        message={t('auth.helpMessage')}
        primaryLabel={t('common.close')}
        onPrimary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.bulletList}>
          <Bullet text={t('auth.helpBullet1')} />
          <Bullet text={t('auth.helpBullet2')} />
          <Bullet text={t('auth.helpBullet3')} />
        </View>
      </AppModal>
      <AppModal
        visible={activeModal === 'loginNotice'}
        variant="info"
        title={t('auth.loginNoticeTitle')}
        message={t('auth.loginNoticeMessage')}
        primaryLabel={t('common.done')}
        onPrimary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      />
      <AppModal
        visible={activeModal === 'centers'}
        variant="info"
        title={t('auth.emergencyCenters')}
        message={centersLoading ? t('auth.centersLoading') : t('auth.centersMessage')}
        primaryLabel={t('common.close')}
        loading={centersLoading}
        loadingLabel={t('common.loading')}
        onPrimary={() => setActiveModal(null)}
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.centersList}>
          {centers.map((center, index) => (
            <View
              key={`${center.name}-${index}`}
              style={[
                styles.centerCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.centerName, { color: colors.text, textAlign, writingDirection }]}>
                {[t('auth.centerAmman'), t('auth.centerZarqa'), t('auth.centerIrbid')][index] ?? center.name}
              </Text>
              <Text style={[styles.centerMeta, { color: colors.muted, textAlign, writingDirection }]}>
                {t('auth.centerStatus')}: {t('auth.available')}
              </Text>
              <Text style={[styles.centerMeta, { color: colors.muted, textAlign, writingDirection }]}>
                {t('auth.centerContact')}: {center.contactNumber}
              </Text>
            </View>
          ))}
        </View>
      </AppModal>
    </SafeAreaView>
  );

  function TopAction({ label, icon, onPress }: { label: string; icon: ReactNode; onPress: () => void }) {
    return (
      <PressableScale onPress={onPress} accessibilityLabel={label} style={styles.topAction}>
        <View style={[styles.topActionContent, { flexDirection: rowDirection }]}>
          <Text
            numberOfLines={1}
            style={[
              styles.topActionText,
              {
                color: colors.text,
                writingDirection,
              },
            ]}
          >
            {label}
          </Text>
          {icon}
        </View>
      </PressableScale>
    );
  }

  function LargeButton({
    title,
    icon,
    variant,
    loading,
    onPress,
    accessibilityLabel,
  }: {
    title: string;
    icon?: ReactNode;
    variant: 'primary' | 'outline';
    loading?: boolean;
    onPress: () => void;
    accessibilityLabel: string;
  }) {
    const isOutline = variant === 'outline';
    const backgroundColor = isOutline ? colors.card : colors.secondary;

    return (
      <PressableScale
        disabled={loading}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.largeButton,
          {
            backgroundColor,
            borderColor: isOutline ? colors.secondary : colors.secondary,
            opacity: loading ? 0.62 : 1,
          },
        ]}
      >
        <View style={[styles.largeButtonContent, { flexDirection: rowDirection }]}>
          {loading ? (
            <ActivityIndicator color={isOutline ? colors.secondary : colors.surface} />
          ) : (
            icon
          )}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.largeButtonText,
              { color: isOutline ? colors.secondary : colors.surface, writingDirection },
            ]}
          >
            {title}
          </Text>
        </View>
      </PressableScale>
    );
  }

  function VerificationCard({
    title,
    icon,
    stacked,
    onPress,
  }: {
    title: string;
    icon: ReactNode;
    stacked: boolean;
    onPress: () => void;
  }) {
    return (
      <PressableScale
        style={[
          styles.verifyCard,
          {
            backgroundColor: colors.blueSoft,
            width: stacked ? '100%' : '48%',
          },
        ]}
        onPress={onPress}
        accessibilityLabel={title}
      >
        <View style={[styles.verifyContent, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
          <View style={styles.verifyIcon}>{icon}</View>
          <Text
            numberOfLines={2}
            style={[
              styles.verifyText,
              {
                color: colors.secondary,
                fontSize: language === 'ar' ? 15 : 14,
                textAlign,
                writingDirection,
              },
            ]}
          >
            {title}
          </Text>
        </View>
      </PressableScale>
    );
  }

  function BottomNavItem({
    label,
    icon,
    active,
    onPress,
  }: {
    label: string;
    icon: ReactNode;
    active?: boolean;
    onPress: () => void;
  }) {
    return (
      <PressableScale onPress={onPress} accessibilityLabel={label} style={styles.navItem}>
        <View style={styles.navItemContent}>
          <View style={[styles.navIconWrap, active && { backgroundColor: colors.blueSoft }]}>{icon}</View>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[styles.navText, { color: active ? colors.secondary : colors.muted, writingDirection }]}
          >
            {label}
          </Text>
        </View>
      </PressableScale>
    );
  }

  function ResultBox({ success, message }: { success: boolean; message: string }) {
    return (
      <View
        style={[
          styles.resultBox,
          {
            backgroundColor: success ? colors.successSoft : colors.warningSoft,
            borderColor: success ? colors.success : colors.warning,
            flexDirection: rowDirection,
          },
        ]}
      >
        <CheckCircle2 size={20} color={success ? colors.success : colors.warning} strokeWidth={2.5} />
        <Text
          style={[
            styles.resultMessage,
            {
              color: success ? colors.success : colors.warning,
              textAlign,
              writingDirection,
            },
          ]}
        >
          {message}
        </Text>
      </View>
    );
  }

  function Bullet({ text }: { text: string }) {
    return (
      <View style={[styles.bulletRow, { flexDirection: rowDirection }]}>
        <Text style={[styles.bulletText, { color: colors.muted, textAlign, writingDirection }]}>{text}</Text>
        <View style={[styles.bulletDot, { backgroundColor: colors.secondary }]} />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 8,
    paddingBottom: 12,
  },
  content: {
    flexGrow: 1,
  },
  topRow: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  topAction: {
    maxWidth: '48%',
    borderRadius: radius.pill,
  },
  topActionContent: {
    minHeight: 40,
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 2,
  },
  topActionText: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  brandArea: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 30,
  },
  logoShell: {
    width: 76,
    height: 76,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  logoBadge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    width: '100%',
    alignItems: 'center',
    marginTop: 18,
  },
  mainTitle: {
    width: '90%',
    fontWeight: '800',
    textAlign: 'center',
  },
  appName: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  actions: {
    gap: 12,
    paddingTop: 2,
  },
  largeButton: {
    height: 60,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.4,
  },
  largeButtonContent: {
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
  },
  largeButtonText: {
    flexShrink: 1,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '800',
    textAlign: 'center',
  },
  cardsRow: {
    width: '100%',
    paddingTop: 8,
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  verifyCard: {
    minHeight: 96,
    borderRadius: 16,
  },
  verifyContent: {
    minHeight: 96,
    padding: 14,
    justifyContent: 'center',
    gap: 10,
  },
  verifyIcon: {
    width: 34,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyText: {
    lineHeight: 20,
    fontWeight: '800',
  },
  bottomNav: {
    minHeight: 78,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    paddingBottom: 4,
  },
  navItem: {
    flex: 1,
    borderRadius: radius.lg,
  },
  navItemContent: {
    minHeight: 66,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 2,
  },
  navIconWrap: {
    minWidth: 58,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    width: '100%',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11,31,58,0.42)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalBackdropFill: {
    flex: 1,
  },
  loginSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    gap: 16,
    ...shadows.lg,
  },
  sheetHeader: {
    alignItems: 'center',
    gap: 12,
  },
  sheetIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitleWrap: {
    flex: 1,
    gap: 3,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  sheetSubtitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 999,
  },
  closeButtonInner: {
    width: 42,
    height: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formError: {
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    fontWeight: '700',
  },
  form: {
    gap: 14,
  },
  demoText: {
    fontSize: 12,
    textAlign: 'center',
  },
  resultCard: {
    borderRadius: radius.md,
    padding: 14,
    gap: 4,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  resultText: {
    fontSize: 14,
    fontWeight: '700',
  },
  resultBox: {
    borderRadius: radius.md,
    padding: 14,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  resultMessage: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '800',
  },
  modalHint: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  bulletList: {
    gap: 10,
  },
  bulletRow: {
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  centersList: {
    gap: 10,
  },
  centerCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  centerName: {
    fontSize: 15,
    fontWeight: '900',
  },
  centerMeta: {
    fontSize: 13,
    fontWeight: '700',
  },
});
