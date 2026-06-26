import { CameraView, useCameraPermissions } from 'expo-camera';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraIcon, Check, RefreshCcw } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { useAppSettings } from '../hooks/useAppSettings';
import { uploadFacePhoto } from '../services/facePhotoApi';
import { getEmergencyProfile } from '../storage/storage';
import { spacing } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'FaceCapture'>;

export function FaceCaptureScreen({ navigation }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const { colors, isRTL, t } = useAppSettings();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const textAlign = isRTL ? 'right' : 'left';
  const writingDirection = isRTL ? 'rtl' : 'ltr';

  if (!permission) {
    return (
      <Screen>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }

  if (!permission.granted) {
    return (
      <Screen>
        <SectionTitle title={t('registration.cameraPermissionTitle')} subtitle={t('registration.cameraPermissionSubtitle')} />
        <AppButton title={t('registration.grantPermission')} onPress={requestPermission} />
      </Screen>
    );
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync({
        base64: false,
        quality: 0.7,
      });
      if (photo && photo.uri) {
        setPhotoUri(photo.uri);
      }
    }
  };

  const retakePicture = () => {
    setPhotoUri(null);
  };

  const saveAndContinue = async () => {
    if (!photoUri) return;
    setLoading(true);
    try {
      const profile = await getEmergencyProfile();
      if (!profile || !profile.user?.id) {
        throw new Error(t('registration.userIdMissing'));
      }

      const response = await uploadFacePhoto({
        userId: profile.user.id,
        imageUri: photoUri,
      });

      if (response.success && response.faceDetected) {
        navigation.navigate('VehicleInfo');
      } else {
        Alert.alert(t('registration.faceValidationFailed'), response.message || t('registration.faceRetakeMessage'));
        setPhotoUri(null);
      }
    } catch (error) {
      Alert.alert(t('registration.faceUploadError'), error instanceof Error ? error.message : t('registration.faceUploadFallback'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SectionTitle
        title={t('registration.facePhotoVerification')}
        subtitle={t('registration.facePhotoSubtitle')}
      />

      <GlassCard>
        <View style={styles.instructions}>
          <Text style={[styles.instructionText, { color: colors.text, textAlign, writingDirection }]}>• {t('registration.faceInstructionFrame')}</Text>
          <Text style={[styles.instructionText, { color: colors.text, textAlign, writingDirection }]}>• {t('registration.faceInstructionLighting')}</Text>
          <Text style={[styles.instructionText, { color: colors.text, textAlign, writingDirection }]}>• {t('registration.faceInstructionSingle')}</Text>
          <Text style={[styles.instructionText, { color: colors.warning, marginTop: 8, textAlign, writingDirection }]}>
            {t('registration.facePrivacyNotice')}
          </Text>
        </View>
      </GlassCard>

      <View style={styles.cameraContainer}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.camera} />
        ) : (
          <CameraView ref={cameraRef} style={styles.camera} facing="front" />
        )}

        {!photoUri && (
          <View style={styles.overlay}>
            <View style={styles.faceFrame} />
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {!photoUri ? (
          <AppButton
            title={t('registration.capturePhoto')}
            onPress={takePicture}
            icon={<CameraIcon size={20} color="#fff" />}
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            <AppButton
              title={t('registration.retake')}
              variant="outline"
              onPress={retakePicture}
              disabled={loading}
              icon={<RefreshCcw size={20} color={colors.primary} />}
            />
            <AppButton
              title={loading ? t('registration.verifyingFace') : t('registration.saveAndContinue')}
              onPress={saveAndContinue}
              disabled={loading}
              icon={!loading ? <Check size={20} color="#fff" /> : undefined}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  instructions: {
    padding: spacing.md,
  },
  instructionText: {
    fontSize: 14,
    marginBottom: 4,
    lineHeight: 20,
  },
  cameraContainer: {
    height: 400,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: spacing.md,
    backgroundColor: '#000',
    position: 'relative',
  },
  camera: {
    flex: 1,
    width: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceFrame: {
    width: 200,
    height: 250,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 100,
    borderStyle: 'dashed',
  },
  actions: {
    marginTop: spacing.xl,
  },
});
