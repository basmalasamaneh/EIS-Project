import AsyncStorage from '@react-native-async-storage/async-storage';

import { EmergencyProfile } from '../types';

const PROFILE_KEY = 'emergencyProfile';
const LOGIN_KEY = 'isLoggedIn';
const AUTH_TOKEN_KEY = 'authToken';
const LAST_ALERT_TIME_KEY = 'lastAlertTime';

export async function getEmergencyProfile(): Promise<EmergencyProfile | null> {
  const value = await AsyncStorage.getItem(PROFILE_KEY);
  return value ? (JSON.parse(value) as EmergencyProfile) : null;
}

export async function saveEmergencyProfile(profile: EmergencyProfile) {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export async function updateEmergencyProfile(
  updater: (profile: EmergencyProfile | null) => EmergencyProfile
) {
  const current = await getEmergencyProfile();
  const next = updater(current);
  await saveEmergencyProfile(next);
  return next;
}

export async function setLoggedIn(value: boolean) {
  await AsyncStorage.setItem(LOGIN_KEY, JSON.stringify(value));
}

export async function getLoggedIn(): Promise<boolean> {
  const value = await AsyncStorage.getItem(LOGIN_KEY);
  return value === 'true';
}

export async function saveAuthToken(token: string) {
  await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function saveLastAlertTime(value: string) {
  await AsyncStorage.setItem(LAST_ALERT_TIME_KEY, value);
}

export async function getLastAlertTime(): Promise<string | null> {
  return AsyncStorage.getItem(LAST_ALERT_TIME_KEY);
}

export async function clearLocalData() {
  await AsyncStorage.multiRemove([PROFILE_KEY, LOGIN_KEY, AUTH_TOKEN_KEY, LAST_ALERT_TIME_KEY]);
}
