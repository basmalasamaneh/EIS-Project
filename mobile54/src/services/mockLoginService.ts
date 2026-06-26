import { sampleProfile } from '../data/mockData';
import {
  getEmergencyProfile,
  saveEmergencyProfile,
  setLoggedIn,
} from '../storage/storage';
import { EmergencyProfile } from '../types';

export async function mockLoginWithFallback(): Promise<EmergencyProfile> {
  await delay(700);

  const existingProfile = await getEmergencyProfile();
  const profile = existingProfile ?? sampleProfile;

  if (!existingProfile) {
    await saveEmergencyProfile(profile);
  }

  await setLoggedIn(true);
  return profile;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
