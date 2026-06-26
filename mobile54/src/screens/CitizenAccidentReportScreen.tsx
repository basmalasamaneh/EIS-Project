import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator, ScrollView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { RootStackParamList } from '../types';
import { useAppSettings } from '../hooks/useAppSettings';
import { submitCitizenAccidentReport } from '../services/citizenAccidentReportApi';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function CitizenAccidentReportScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { t, isRTL } = useAppSettings();

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('citizenReport.errorTitle'), t('citizenReport.cameraPermission'));
        return;
      }
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!fullName || !phoneNumber || !photoUri) {
      Alert.alert(t('citizenReport.errorTitle'), t('citizenReport.requiredFields'));
      return;
    }

    setLoading(true);
    try {
      let latitude;
      let longitude;

      if (Platform.OS !== 'web') {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          latitude = location.coords.latitude;
          longitude = location.coords.longitude;
        }
      }

      await submitCitizenAccidentReport({
        fullName,
        phoneNumber,
        description,
        photoUri,
        latitude,
        longitude
      });

      Alert.alert(t('citizenReport.successTitle'), t('citizenReport.successMessage'), [
        { text: t('common.done'), onPress: () => navigation.goBack() }
      ]);
    } catch (error: any) {
      Alert.alert(t('citizenReport.errorTitle'), error.message || t('citizenReport.errorMessage'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, isRTL && styles.textRTL]}>{t('citizenReport.title')}</Text>
        <Text style={[styles.subtitle, isRTL && styles.textRTL]}>{t('citizenReport.subtitle')}</Text>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, isRTL && styles.textRTL]}>{t('citizenReport.fullName')}</Text>
          <TextInput
            style={[styles.input, isRTL && styles.inputRTL]}
            value={fullName}
            onChangeText={setFullName}
            placeholder={t('citizenReport.fullName')}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, isRTL && styles.textRTL]}>{t('citizenReport.phoneNumber')}</Text>
          <TextInput
            style={[styles.input, isRTL && styles.inputRTL]}
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            placeholder={t('citizenReport.phoneNumber')}
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, isRTL && styles.textRTL]}>{t('citizenReport.description')}</Text>
          <TextInput
            style={[styles.input, styles.textArea, isRTL && styles.inputRTL]}
            value={description}
            onChangeText={setDescription}
            placeholder={t('citizenReport.descriptionPlaceholder')}
            multiline
            numberOfLines={4}
          />
        </View>

        <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
          <Ionicons name="camera-outline" size={24} color="#0B1F3A" />
          <Text style={[styles.photoButtonText, isRTL && styles.textRTL]}>
            {photoUri ? t('citizenReport.retakePhoto') : t('citizenReport.attachPhoto')}
          </Text>
        </TouchableOpacity>

        {photoUri && (
          <View style={styles.photoPreviewContainer}>
            <Image source={{ uri: photoUri }} style={styles.photoPreview} />
            <Text style={[styles.photoAttachedText, isRTL && styles.textRTL]}>{t('citizenReport.photoAttached')}</Text>
          </View>
        )}

        <TouchableOpacity 
          style={[styles.submitButton, loading && styles.submitButtonDisabled]} 
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>{t('citizenReport.submit')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  container: {
    padding: 20,
    flexGrow: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0B1F3A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1F2937',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  inputRTL: {
    textAlign: 'right',
  },
  textRTL: {
    textAlign: 'right',
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  photoButtonText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#0B1F3A',
    fontWeight: '500',
  },
  photoPreviewContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 8,
  },
  photoAttachedText: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 'auto',
  },
  submitButtonDisabled: {
    backgroundColor: '#FCA5A5',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
