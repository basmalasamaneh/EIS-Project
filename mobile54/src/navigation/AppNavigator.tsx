import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAppSettings } from '../hooks/useAppSettings';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { EditSectionScreen } from '../screens/EditSectionScreen';
import { EmergencyContactScreen } from '../screens/EmergencyContactScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MedicalProfileScreen } from '../screens/MedicalProfileScreen';
import { PrivacyConsentScreen } from '../screens/PrivacyConsentScreen';
import { ProfileCompletedScreen } from '../screens/ProfileCompletedScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { FaceCaptureScreen } from '../screens/FaceCaptureScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { VehicleInfoScreen } from '../screens/VehicleInfoScreen';
import { CitizenAccidentReportScreen } from '../screens/CitizenAccidentReportScreen';

import { RootStackParamList } from '../types';
import { MainTabNavigator } from './MainTabNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const { colors, themeMode } = useAppSettings();

  const navigationTheme = {
    ...(themeMode === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(themeMode === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.card,
      border: colors.border,
      primary: colors.secondary,
      text: colors.text,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'fade_from_bottom',
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="FaceCapture" component={FaceCaptureScreen} />
        <Stack.Screen name="VehicleInfo" component={VehicleInfoScreen} />
        <Stack.Screen name="MedicalProfile" component={MedicalProfileScreen} />
        <Stack.Screen name="EmergencyContact" component={EmergencyContactScreen} />
        <Stack.Screen name="PrivacyConsent" component={PrivacyConsentScreen} />
        <Stack.Screen name="ProfileCompleted" component={ProfileCompletedScreen} />
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="EditSection" component={EditSectionScreen} />
        <Stack.Screen name="CitizenAccidentReport" component={CitizenAccidentReportScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
