import { emptyProfile } from '../data/mockData';
import { getAuthToken, saveAuthToken } from '../storage/storage';
import { EmergencyProfile } from '../types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

type BackendUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  phone?: string;
  emergency_contact?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  medical_conditions?: {
    bloodType?: string;
    chronicDisease?: string;
    chronicDiseases?: string[];
    otherNotes?: string;
    drugAllergies?: string;
    currentMedications?: string;
  } | null;
  blood_type?: string;
  chronic_disease?: string;
  medical_notes?: string;
  drug_allergies?: string;
  current_medications?: string;
  vehicle_number?: string;
  vehicle_plate?: string;
  vehicle_type?: string;
  vehicle_color?: string;
  vehicle_year?: string;
  gps_enabled?: boolean;
  completed_steps?: string[];
  account_activated?: boolean;
};

type RequestOptions = RequestInit & {
  auth?: boolean;
};

export function hasBackendUrl() {
  return Boolean(API_BASE_URL);
}

export function getBackendUrl() {
  return API_BASE_URL;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('EXPO_PUBLIC_API_URL is not configured.');
  }

  const token = options.auth ? await getAuthToken() : null;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success === false) {
    throw new Error(body?.message || body?.error || `Request failed with status ${response.status}`);
  }

  return (body?.data ?? body) as T;
}

export async function registerDriverAccount(profile: EmergencyProfile) {
  const { firstName, lastName } = splitFullName(profile.user.fullName);
  const data = await request<{ user: BackendUser; token: string }>('/mobile/register/step1', {
    method: 'POST',
    body: JSON.stringify({
      firstName,
      lastName,
      phone: profile.user.phoneNumber,
      password: profile.user.password,
      passwordConfirm: profile.user.password,
    }),
  });

  await saveAuthToken(data.token);
  return mergeBackendUser(profile, data.user);
}

export async function loginDriver(phone: string, password: string) {
  const loginData = await request<{ token: string; userId: number; phone: string; role: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone, password }),
  });

  await saveAuthToken(loginData.token);
  const profile = await getBackendProfile();

  return {
    ...profile,
    user: {
      ...profile.user,
      id: loginData.userId,
      phoneNumber: loginData.phone || profile.user.phoneNumber,
      password,
    },
  };
}

export async function getBackendProfile() {
  const data = await request<{ user: BackendUser }>('/users/me', {
    method: 'GET',
    auth: true,
  });

  return mergeBackendUser(emptyProfile, data.user);
}

export async function syncBackendProfile(profile: EmergencyProfile) {
  const { firstName, lastName } = splitFullName(profile.user.fullName);
  const data = await request<{ user: BackendUser }>('/users/me', {
    method: 'PUT',
    auth: true,
    body: JSON.stringify({
      firstName,
      lastName,
      emergencyContact: profile.emergencyContact.contactPhone,
      emergencyContactName: profile.emergencyContact.contactName,
      emergencyContactPhone: profile.emergencyContact.contactPhone,
      emergencyContactRelationship: profile.emergencyContact.relationship,
      bloodType: profile.medicalProfile.bloodType,
      chronicDisease: profile.medicalProfile.chronicDiseases.join(', '),
      medicalNotes: profile.medicalProfile.medicalNotes,
      drugAllergies: profile.medicalProfile.drugAllergies,
      currentMedications: profile.medicalProfile.currentMedications,
      vehicleNumber: profile.vehicle.plateNumber,
      vehiclePlate: profile.vehicle.plateNumber,
      vehicleType: profile.vehicle.vehicleType,
      vehicleColor: profile.vehicle.vehicleColor,
      vehicleYear: profile.vehicle.manufacturingYear,
    }),
  });

  return mergeBackendUser(profile, data.user);
}

export async function acceptBackendConsent() {
  const data = await request<{ user: BackendUser }>('/mobile/register/step4', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ gpsEnabled: true }),
  });

  return data.user;
}

function splitFullName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || 'Driver',
    lastName: parts.slice(1).join(' ') || 'EIS',
  };
}

function mergeBackendUser(current: EmergencyProfile, user: BackendUser): EmergencyProfile {
  const chronicDiseases = Array.isArray(user.medical_conditions?.chronicDiseases)
    ? user.medical_conditions.chronicDiseases
    : splitList(user.chronic_disease || user.medical_conditions?.chronicDisease);

  const completedSteps = Array.isArray(user.completed_steps) ? user.completed_steps : [];
  const consentAccepted = Boolean(user.account_activated || completedSteps.includes('step4') || user.gps_enabled);

  return {
    ...current,
    user: {
      ...current.user,
      id: user.id ?? current.user.id,
      fullName: `${user.first_name || ''} ${user.last_name || ''}`.trim() || current.user.fullName,
      phoneNumber: user.phone || current.user.phoneNumber,
    },
    vehicle: {
      plateNumber: user.vehicle_plate || user.vehicle_number || current.vehicle.plateNumber,
      vehicleType: user.vehicle_type || current.vehicle.vehicleType,
      vehicleColor: user.vehicle_color || current.vehicle.vehicleColor,
      manufacturingYear: user.vehicle_year || current.vehicle.manufacturingYear,
    },
    medicalProfile: {
      bloodType: user.blood_type || user.medical_conditions?.bloodType || current.medicalProfile.bloodType,
      chronicDiseases: chronicDiseases.length ? chronicDiseases : current.medicalProfile.chronicDiseases,
      drugAllergies: user.drug_allergies || user.medical_conditions?.drugAllergies || current.medicalProfile.drugAllergies,
      currentMedications:
        user.current_medications || user.medical_conditions?.currentMedications || current.medicalProfile.currentMedications,
      medicalNotes: user.medical_notes || user.medical_conditions?.otherNotes || current.medicalProfile.medicalNotes,
    },
    emergencyContact: {
      contactName: user.emergency_contact_name || current.emergencyContact.contactName,
      contactPhone: user.emergency_contact_phone || user.emergency_contact || current.emergencyContact.contactPhone,
      relationship: user.emergency_contact_relationship || current.emergencyContact.relationship,
    },
    consent: {
      accepted: consentAccepted || current.consent.accepted,
      acceptedAt:
        consentAccepted && !current.consent.acceptedAt ? new Date().toISOString() : current.consent.acceptedAt,
    },
    profileCompleted: consentAccepted || current.profileCompleted,
  };
}

function splitList(value?: string) {
  return (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}
