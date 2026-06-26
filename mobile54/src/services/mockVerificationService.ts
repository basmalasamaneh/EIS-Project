import { EmergencyProfile } from '../types';

export type VehicleVerificationResult = {
  registered: boolean;
  message: string;
};

export type MedicalVerificationResult = {
  complete: boolean;
  message: string;
};

export type MockWeather = {
  title: string;
  city: string;
  temperature: string;
  message: string;
};

export async function getMockWeather(): Promise<MockWeather> {
  await delay(500);

  return {
    title: 'الطقس اليوم',
    city: 'عمّان',
    temperature: '24°C',
    message: 'الجو مناسب للقيادة',
  };
}

export async function verifyVehicleRegistration(
  plateNumber: string
): Promise<VehicleVerificationResult> {
  await delay(700);

  return {
    registered: Boolean(plateNumber.trim()),
    message: plateNumber.trim()
      ? 'المركبة مسجلة في نظام EIS'
      : 'يرجى إدخال رقم اللوحة للتحقق.',
  };
}

export async function verifyMedicalProfile(
  profile: EmergencyProfile | null
): Promise<MedicalVerificationResult> {
  await delay(700);

  if (!profile) {
    return {
      complete: false,
      message: 'لا يوجد ملف طبي محفوظ، يرجى إنشاء حساب أولاً.',
    };
  }

  const complete = Boolean(
    profile.medicalProfile.bloodType.trim() ||
      profile.medicalProfile.chronicDiseases.length ||
      profile.medicalProfile.medicalNotes.trim()
  );

  return {
    complete,
    message: complete ? 'الملف الطبي مكتمل' : 'الملف الطبي بحاجة إلى استكمال.',
  };
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
