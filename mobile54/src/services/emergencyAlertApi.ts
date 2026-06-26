import { EmergencyProfile } from '../types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export type EmergencyAlertPayload = {
  driverId?: string | number;
  phoneNumber?: string;
  plateNumber: string;
  latitude?: number | null;
  longitude?: number | null;
};

export type EmergencyAlertResponse = {
  success: boolean;
  message?: string;
  alert?: {
    id: number;
    status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';
    createdAt: string;
  };
  mockMode?: boolean;
};

export function buildEmergencyAlertPayload(
  profile: EmergencyProfile,
  location?: { latitude: number; longitude: number } | null
): EmergencyAlertPayload {
  return {
    driverId: profile.user.id,
    phoneNumber: profile.user.phoneNumber,
    plateNumber: profile.vehicle.plateNumber,
    latitude: location?.latitude ?? null,
    longitude: location?.longitude ?? null,
  };
}

export async function sendEmergencyAlert(
  payload: EmergencyAlertPayload,
  token?: string | null
): Promise<EmergencyAlertResponse> {
  if (!API_BASE_URL) {
    await delay(700);

    return {
      success: true,
      message: 'Development fallback: EXPO_PUBLIC_API_URL is not configured.',
      alert: {
        id: Date.now(),
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      },
      mockMode: true,
    };
  }

  const response = await fetch(`${API_BASE_URL}/api/emergency-alerts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const responseBody = await response.json().catch(() => null);

  if (!response.ok || responseBody?.success === false) {
    throw new Error(responseBody?.message || `Emergency alert failed with ${response.status}`);
  }

  return responseBody as EmergencyAlertResponse;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
