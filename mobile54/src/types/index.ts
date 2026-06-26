import { NavigatorScreenParams } from '@react-navigation/native';

export type User = {
  id?: number | string;
  fullName: string;
  phoneNumber: string;
  password: string;
};

export type Vehicle = {
  plateNumber: string;
  vehicleType: string;
  vehicleColor: string;
  manufacturingYear: string;
};

export type MedicalProfile = {
  bloodType: string;
  chronicDiseases: string[];
  drugAllergies: string;
  currentMedications: string;
  medicalNotes: string;
};

export type EmergencyContact = {
  contactName: string;
  contactPhone: string;
  relationship: string;
};

export type Consent = {
  accepted: boolean;
  acceptedAt: string;
};

export type EmergencyProfile = {
  user: User;
  vehicle: Vehicle;
  medicalProfile: MedicalProfile;
  emergencyContact: EmergencyContact;
  consent: Consent;
  profileCompleted: boolean;
};

export type MainTabParamList = {
  Home: undefined;
  EmergencyProfile: undefined;
  Chatbot: undefined;
  Vehicle: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Register: undefined;
  FaceCapture: undefined;
  VehicleInfo: undefined;
  MedicalProfile: undefined;
  EmergencyContact: undefined;
  PrivacyConsent: undefined;
  ProfileCompleted: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Home: undefined;
  MyProfile: undefined;
  EditProfile: undefined;
  EditSection: { section: 'driver' | 'vehicle' | 'medical' | 'contact' | 'consent' };
  Settings: undefined;
  CitizenAccidentReport: undefined;
};
