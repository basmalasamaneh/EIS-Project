import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  Car,
  Check,
  Hash,
  HeartPulse,
  LockKeyhole,
  Palette,
  Phone,
  PhoneCall,
  UserRound,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { AppModal } from '../components/AppModal';
import { GlassCard } from '../components/GlassCard';
import { emptyProfile } from '../data/mockData';
import { useAppSettings } from '../hooks/useAppSettings';
import { hasBackendUrl, syncBackendProfile } from '../services/mobileBackendApi';
import { getEmergencyProfile, saveEmergencyProfile } from '../storage/storage';
import { radius, shadows, spacing, typography } from '../theme';
import { EmergencyProfile, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EditSection'>;

type Section = 'driver' | 'vehicle' | 'medical' | 'contact' | 'consent';

interface SectionConfig {
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  icon: React.ReactNode;
}

export function EditSectionScreen({ route, navigation }: Props) {
  const { section } = route.params;
  const { colors, isRTL, t } = useAppSettings();
  const [profile, setProfile] = useState<EmergencyProfile>(emptyProfile);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);

  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';

  // Load profile once
  useFocusEffect(
    useCallback(() => {
      getEmergencyProfile().then((p) => {
        setProfile(p ?? emptyProfile);
        setLoaded(true);
      });
    }, [])
  );

  // ── Section metadata ─────────────────────────────────────────────────────────
  const sectionConfig: Record<Section, SectionConfig> = {
    driver: {
      titleAr: 'تعديل معلومات السائق',
      titleEn: 'Edit Driver Information',
      subtitleAr: 'قم بتحديث اسمك ورقم هاتفك في نظام EIS.',
      subtitleEn: 'Update your name and phone number in EIS.',
      icon: <UserRound size={24} color={colors.secondary} strokeWidth={2.4} />,
    },
    vehicle: {
      titleAr: 'تعديل بيانات المركبة',
      titleEn: 'Edit Vehicle Information',
      subtitleAr: 'قم بتحديث بيانات المركبة المسجلة في نظام EIS.',
      subtitleEn: 'Update your registered vehicle data in EIS.',
      icon: <Car size={24} color={colors.secondary} strokeWidth={2.4} />,
    },
    medical: {
      titleAr: 'تعديل الملف الطبي',
      titleEn: 'Edit Medical Profile',
      subtitleAr: 'قم بتحديث بياناتك الطبية لمساعدة فرق الإسعاف.',
      subtitleEn: 'Update your medical data to help responders act faster.',
      icon: <HeartPulse size={24} color={colors.emergency} strokeWidth={2.4} />,
    },
    contact: {
      titleAr: 'تعديل جهة اتصال الطوارئ',
      titleEn: 'Edit Emergency Contact',
      subtitleAr: 'قم بتحديث بيانات الشخص الذي يُتواصل معه في حالات الطوارئ.',
      subtitleEn: 'Update the person emergency teams can contact when needed.',
      icon: <PhoneCall size={24} color={colors.success} strokeWidth={2.4} />,
    },
    consent: {
      titleAr: 'تعديل الموافقة والخصوصية',
      titleEn: 'Edit Privacy & Consent',
      subtitleAr: 'تحكم بمشاركة بياناتك مع جهات الطوارئ المصرح لها.',
      subtitleEn: 'Control how your data is shared with authorized emergency teams.',
      icon: <LockKeyhole size={24} color={colors.primary} strokeWidth={2.4} />,
    },
  };

  const cfg = sectionConfig[section];

  // ── Validation ───────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    if (section === 'driver') {
      if (!profile.user.fullName.trim()) {
        Alert.alert(isRTL ? 'حقل مطلوب' : 'Required', isRTL ? 'الاسم الكامل مطلوب' : 'Full name is required');
        return false;
      }
      if (!profile.user.phoneNumber.trim()) {
        Alert.alert(isRTL ? 'حقل مطلوب' : 'Required', isRTL ? 'رقم الهاتف مطلوب' : 'Phone number is required');
        return false;
      }
    }
    if (section === 'vehicle') {
      if (!profile.vehicle.plateNumber.trim()) {
        Alert.alert(isRTL ? 'حقل مطلوب' : 'Required', isRTL ? 'رقم اللوحة مطلوب' : 'Plate number is required');
        return false;
      }
      if (!profile.vehicle.vehicleType.trim()) {
        Alert.alert(isRTL ? 'حقل مطلوب' : 'Required', isRTL ? 'نوع المركبة مطلوب' : 'Vehicle type is required');
        return false;
      }
    }
    if (section === 'contact') {
      if (!profile.emergencyContact.contactName.trim()) {
        Alert.alert(isRTL ? 'حقل مطلوب' : 'Required', isRTL ? 'اسم جهة الاتصال مطلوب' : 'Contact name is required');
        return false;
      }
      if (!profile.emergencyContact.contactPhone.trim()) {
        Alert.alert(isRTL ? 'حقل مطلوب' : 'Required', isRTL ? 'رقم الهاتف مطلوب' : 'Contact phone is required');
        return false;
      }
    }
    return true;
  };

  // ── Save ─────────────────────────────────────────────────────────────────────
  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const nextProfile: EmergencyProfile = {
        ...profile,
        medicalProfile: {
          ...profile.medicalProfile,
          chronicDiseases: profile.medicalProfile.chronicDiseases.length
            ? profile.medicalProfile.chronicDiseases
            : ['None'],
        },
        consent: section === 'consent'
          ? {
              accepted: profile.consent.accepted,
              acceptedAt: profile.consent.accepted
                ? (profile.consent.acceptedAt || new Date().toISOString())
                : (profile.consent.acceptedAt || ''),
            }
          : profile.consent,
      };

      const synced = hasBackendUrl() ? await syncBackendProfile(nextProfile) : nextProfile;
      await saveEmergencyProfile(synced);
      setSuccessVisible(true);
    } catch (err) {
      Alert.alert(
        isRTL ? 'خطأ' : 'Error',
        err instanceof Error ? err.message : (isRTL ? 'تعذر حفظ التعديلات' : 'Could not save changes'),
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Field helpers ─────────────────────────────────────────────────────────────
  const setUser = (patch: Partial<typeof profile.user>) =>
    setProfile((p) => ({ ...p, user: { ...p.user, ...patch } }));

  const setVehicle = (patch: Partial<typeof profile.vehicle>) =>
    setProfile((p) => ({ ...p, vehicle: { ...p.vehicle, ...patch } }));

  const setMedical = (patch: Partial<typeof profile.medicalProfile>) =>
    setProfile((p) => ({ ...p, medicalProfile: { ...p.medicalProfile, ...patch } }));

  const setContact = (patch: Partial<typeof profile.emergencyContact>) =>
    setProfile((p) => ({ ...p, emergencyContact: { ...p.emergencyContact, ...patch } }));

  // ── Render fields per section ─────────────────────────────────────────────────
  const renderFields = () => {
    switch (section) {
      case 'driver':
        return (
          <View style={styles.fields}>
            <AppInput
              label={isRTL ? 'الاسم الكامل' : 'Full Name'}
              placeholder="Omar Khaled"
              value={profile.user.fullName}
              icon={<UserRound size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setUser({ fullName: v })}
            />
            <AppInput
              label={isRTL ? 'رقم الهاتف' : 'Phone Number'}
              keyboardType="phone-pad"
              value={profile.user.phoneNumber}
              icon={<Phone size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setUser({ phoneNumber: v })}
            />
          </View>
        );

      case 'vehicle':
        return (
          <View style={styles.fields}>
            <AppInput
              label={isRTL ? 'رقم اللوحة' : 'Plate Number'}
              placeholder="12-34567"
              value={profile.vehicle.plateNumber}
              icon={<Hash size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setVehicle({ plateNumber: v })}
            />
            <AppInput
              label={isRTL ? 'نوع المركبة' : 'Vehicle Type'}
              placeholder="Toyota Corolla"
              value={profile.vehicle.vehicleType}
              icon={<Car size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setVehicle({ vehicleType: v })}
            />
            <AppInput
              label={isRTL ? 'لون المركبة' : 'Vehicle Color'}
              placeholder="White"
              value={profile.vehicle.vehicleColor}
              icon={<Palette size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setVehicle({ vehicleColor: v })}
            />
            <AppInput
              label={isRTL ? 'سنة الصنع' : 'Manufacturing Year'}
              placeholder="2020"
              keyboardType="number-pad"
              value={profile.vehicle.manufacturingYear}
              icon={<Calendar size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setVehicle({ manufacturingYear: v })}
            />
          </View>
        );

      case 'medical':
        return (
          <View style={styles.fields}>
            <AppInput
              label={isRTL ? 'فصيلة الدم' : 'Blood Type'}
              placeholder="O+"
              value={profile.medicalProfile.bloodType}
              icon={<HeartPulse size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setMedical({ bloodType: v })}
            />
            <AppInput
              label={isRTL ? 'الأمراض المزمنة' : 'Chronic Diseases'}
              placeholder={isRTL ? 'مرض السكري، ضغط الدم' : 'Diabetes, Hypertension'}
              value={profile.medicalProfile.chronicDiseases.filter((d) => d !== 'None').join(', ')}
              onChangeText={(v) =>
                setMedical({ chronicDiseases: v.split(',').map((s) => s.trim()).filter(Boolean) })
              }
            />
            <AppInput
              label={isRTL ? 'حساسية الأدوية' : 'Drug Allergies'}
              placeholder="Penicillin"
              value={profile.medicalProfile.drugAllergies}
              onChangeText={(v) => setMedical({ drugAllergies: v })}
            />
            <AppInput
              label={isRTL ? 'الأدوية الحالية' : 'Current Medications'}
              placeholder={isRTL ? 'ميتفورمين 500mg' : 'Metformin 500mg'}
              value={profile.medicalProfile.currentMedications}
              onChangeText={(v) => setMedical({ currentMedications: v })}
            />
            <AppInput
              label={isRTL ? 'ملاحظات طبية' : 'Medical Notes'}
              placeholder={isRTL ? 'أي ملاحظات إضافية' : 'Any additional notes'}
              value={profile.medicalProfile.medicalNotes}
              onChangeText={(v) => setMedical({ medicalNotes: v })}
            />
          </View>
        );

      case 'contact':
        return (
          <View style={styles.fields}>
            <AppInput
              label={isRTL ? 'اسم جهة الاتصال' : 'Contact Name'}
              placeholder="Ahmad Khaled"
              value={profile.emergencyContact.contactName}
              icon={<UserRound size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setContact({ contactName: v })}
            />
            <AppInput
              label={isRTL ? 'رقم الهاتف' : 'Contact Phone'}
              keyboardType="phone-pad"
              value={profile.emergencyContact.contactPhone}
              icon={<Phone size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setContact({ contactPhone: v })}
            />
            <AppInput
              label={isRTL ? 'صلة القرابة' : 'Relationship'}
              placeholder={isRTL ? 'أخ، زوجة، أب...' : 'Brother, Wife, Father...'}
              value={profile.emergencyContact.relationship}
              icon={<PhoneCall size={18} color={colors.muted} strokeWidth={2.4} />}
              onChangeText={(v) => setContact({ relationship: v })}
            />
          </View>
        );

      case 'consent':
        return (
          <View style={styles.fields}>
            <View
              style={[
                styles.consentRow,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <View style={[styles.consentText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.consentLabel, { color: colors.text, textAlign }]}>
                  {isRTL ? 'قبول الموافقة' : 'Accept Consent'}
                </Text>
                <Text style={[styles.consentSub, { color: colors.muted, textAlign }]}>
                  {isRTL
                    ? 'تسمح بمشاركة بياناتك مع جهات الطوارئ المصرح لها فقط عند الاستجابة للطوارئ.'
                    : 'Allow sharing your data with authorized emergency teams only during emergency response.'}
                </Text>
              </View>
              <Switch
                value={profile.consent.accepted}
                onValueChange={(v) =>
                  setProfile((p) => ({
                    ...p,
                    consent: {
                      accepted: v,
                      acceptedAt: v ? new Date().toISOString() : p.consent.acceptedAt,
                    },
                  }))
                }
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.surface}
              />
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  if (!loaded) return null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <Animated.View
          entering={FadeInDown.duration(280)}
          style={[
            styles.header,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              shadowColor: colors.shadow,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <View style={[styles.headerIcon, { backgroundColor: colors.blueSoft }]}>
            {cfg.icon}
          </View>
          <View style={[styles.headerText, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.headerTitle, { color: colors.text, textAlign, writingDirection }]}>
              {isRTL ? cfg.titleAr : cfg.titleEn}
            </Text>
            <Text style={[styles.headerSub, { color: colors.muted, textAlign, writingDirection }]}>
              {isRTL ? cfg.subtitleAr : cfg.subtitleEn}
            </Text>
          </View>
        </Animated.View>

        {/* Fields Card */}
        <Animated.View entering={FadeInDown.delay(80).duration(280)}>
          <GlassCard style={styles.card}>{renderFields()}</GlassCard>
        </Animated.View>

        {/* Save Button */}
        <Animated.View entering={FadeInDown.delay(160).duration(280)} style={styles.actions}>
          <AppButton
            title={saving ? (isRTL ? 'جاري الحفظ...' : 'Saving...') : (isRTL ? 'حفظ التعديلات' : 'Save Changes')}
            loading={saving}
            disabled={saving}
            icon={!saving ? <Check size={19} color={colors.surface} strokeWidth={2.5} /> : undefined}
            onPress={save}
            accessibilityLabel={isRTL ? 'حفظ التعديلات' : 'Save Changes'}
          />
          <AppButton
            title={isRTL ? 'رجوع' : 'Go Back'}
            variant="outline"
            disabled={saving}
            onPress={() => navigation.goBack()}
            accessibilityLabel={isRTL ? 'رجوع' : 'Go Back'}
          />
        </Animated.View>
      </ScrollView>

      {/* Success Modal */}
      <AppModal
        visible={successVisible}
        title={isRTL ? 'تم الحفظ بنجاح ✅' : 'Changes Saved ✅'}
        message={
          isRTL
            ? 'تم حفظ التعديلات بنجاح في نظام EIS.'
            : 'Your changes were saved successfully in EIS.'
        }
        primaryLabel={isRTL ? 'تم' : 'Done'}
        onPrimary={() => {
          setSuccessVisible(false);
          navigation.goBack();
        }}
        onClose={() => setSuccessVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    padding: spacing.xl,
    paddingBottom: 120,
    gap: spacing.lg,
  },
  header: {
    borderRadius: radius.xxl,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.sm,
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  headerTitle: {
    ...typography.h2,
  },
  headerSub: {
    ...typography.caption,
    fontSize: 13,
  },
  card: {
    padding: spacing.lg,
  },
  fields: {
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.md,
  },
  consentRow: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  consentText: {
    flex: 1,
    gap: spacing.xs,
  },
  consentLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  consentSub: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 19,
  },
});
