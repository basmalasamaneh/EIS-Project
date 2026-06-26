import { EmergencyProfile } from '../types';

export const EIS_API_URL = 'https://your-dashboard-api.com/api/assistance-requests';

export type AssistanceRequestPayload = {
  requestType: 'MANUAL_DRIVER_ASSISTANCE';
  source: 'EIS_DRIVER_APP';
  status: 'PENDING';
  createdAt: string;
  driver: {
    fullName: string;
    phoneNumber: string;
  };
  vehicle: EmergencyProfile['vehicle'];
  medical: EmergencyProfile['medicalProfile'];
  emergencyContact: EmergencyProfile['emergencyContact'];
  consent: EmergencyProfile['consent'];
};

export function buildAssistancePayload(profile: EmergencyProfile): AssistanceRequestPayload {
  return {
    requestType: 'MANUAL_DRIVER_ASSISTANCE',
    source: 'EIS_DRIVER_APP',
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    driver: {
      fullName: profile.user.fullName,
      phoneNumber: profile.user.phoneNumber,
    },
    vehicle: profile.vehicle,
    medical: profile.medicalProfile,
    emergencyContact: profile.emergencyContact,
    consent: profile.consent,
  };
}

export async function sendAssistanceRequest(payload: AssistanceRequestPayload) {
  if (EIS_API_URL.includes('your-dashboard-api.com')) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return {
      success: true,
      mode: 'mock' as const,
      requestId: `MOCK-${Date.now()}`,
      sentAt: payload.createdAt,
    };
  }

  const response = await fetch(EIS_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('Unable to send assistance request.');
  }

  return {
    success: true,
    mode: 'api' as const,
    requestId: undefined,
    sentAt: payload.createdAt,
  };
}
