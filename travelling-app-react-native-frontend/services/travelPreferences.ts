import AsyncStorage from "@react-native-async-storage/async-storage";
import { getCurrentUser } from "./authService";

export type TravelPreferences = {
  favorites: string[];
  recent: string[];
  comparison: string[];
};

const empty: TravelPreferences = { favorites: [], recent: [], comparison: [] };

async function key() {
  const user = await getCurrentUser();
  return `travel_preferences:${user?.id || "guest"}`;
}

export async function getTravelPreferences(): Promise<TravelPreferences> {
  const value = await AsyncStorage.getItem(await key());
  if (!value) return { ...empty };
  try {
    return { ...empty, ...JSON.parse(value) };
  } catch {
    return { ...empty };
  }
}

async function update(change: (current: TravelPreferences) => TravelPreferences) {
  const current = await getTravelPreferences();
  const next = change(current);
  await AsyncStorage.setItem(await key(), JSON.stringify(next));
  return next;
}

export const toggleFavorite = (tourId: string) =>
  update((current) => ({
    ...current,
    favorites: current.favorites.includes(tourId)
      ? current.favorites.filter((id) => id !== tourId)
      : [tourId, ...current.favorites],
  }));

export const addRecentTour = (tourId: string) =>
  update((current) => ({
    ...current,
    recent: [tourId, ...current.recent.filter((id) => id !== tourId)].slice(0, 10),
  }));

export const toggleComparison = (tourId: string) =>
  update((current) => {
    if (current.comparison.includes(tourId)) {
      return { ...current, comparison: current.comparison.filter((id) => id !== tourId) };
    }
    if (current.comparison.length >= 3) throw new Error("Chỉ có thể so sánh tối đa 3 tour.");
    return { ...current, comparison: [...current.comparison, tourId] };
  });

export const clearComparison = () => update((current) => ({ ...current, comparison: [] }));
