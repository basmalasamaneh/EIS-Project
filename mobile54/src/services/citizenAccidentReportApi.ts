const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export interface CitizenReportPayload {
  fullName: string;
  phoneNumber: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  photoUri: string;
}

export const submitCitizenAccidentReport = async (payload: CitizenReportPayload) => {
  const formData = new FormData();
  formData.append('fullName', payload.fullName);
  formData.append('phoneNumber', payload.phoneNumber);
  if (payload.description) formData.append('description', payload.description);
  if (payload.latitude) formData.append('latitude', String(payload.latitude));
  if (payload.longitude) formData.append('longitude', String(payload.longitude));

  // Required by backend
  formData.append('source', 'EIS_MOBILE_APP');
  formData.append('alertType', 'CITIZEN_ACCIDENT_REPORT');

  // Photo
  const filename = payload.photoUri.split('/').pop() || 'accident_photo.jpg';
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? `image/${match[1]}` : 'image/jpeg';

  formData.append('photo', {
    uri: payload.photoUri,
    name: filename,
    type,
  } as any);

  try {
    const response = await fetch(`${API_BASE_URL}/api/mobile/citizen-accident-reports`, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json',
      },
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Failed to submit report');
    }
    return result;
  } catch (error) {
    console.error('Citizen report submission error:', error);
    throw error;
  }
};
