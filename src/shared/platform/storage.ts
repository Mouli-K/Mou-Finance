import { Preferences } from '@capacitor/preferences';

export async function getStoredValue(key: string) {
  const result = await Preferences.get({ key });
  return result.value;
}

export async function setStoredValue(key: string, value: string) {
  await Preferences.set({ key, value });
}

export async function removeStoredValue(key: string) {
  await Preferences.remove({ key });
}
