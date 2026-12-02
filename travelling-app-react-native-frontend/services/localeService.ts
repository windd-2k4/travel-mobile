import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppLanguage = 'vi' | 'en';
const KEY = 'travel_mobile_language';
let currentLanguage: AppLanguage = 'vi';

export const getAppLanguage = () => currentLanguage;
export const getAppLocale = () => currentLanguage === 'vi' ? 'vi-VN' : 'en-US';
export const loadAppLanguage = async () => {
  const saved = await AsyncStorage.getItem(KEY);
  currentLanguage = saved === 'en' ? 'en' : 'vi';
  return currentLanguage;
};
export const saveAppLanguage = async (language: AppLanguage) => {
  currentLanguage = language;
  await AsyncStorage.setItem(KEY, language);
};
