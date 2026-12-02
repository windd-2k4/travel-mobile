import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { getTourById, Tour } from "../services/tourService";
import { getTravelPreferences, toggleComparison, toggleFavorite, TravelPreferences } from "../services/travelPreferences";
import { LoadingCards, StatePanel, TourCard, travelColors } from "../components/customer/CustomerUi";

export default function FavoritesScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<"favorites" | "recent">("favorites");
  const [preferences, setPreferences] = useState<TravelPreferences>({ favorites: [], recent: [], comparison: [] });
  const [tours, setTours] = useState<Record<string, Tour>>({});
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const next = await getTravelPreferences();
    setPreferences(next);
    const ids = [...new Set([...next.favorites, ...next.recent])];
    const values = await Promise.all(ids.map((id) => getTourById(id).catch(() => null)));
    setTours(Object.fromEntries(values.filter(Boolean).map((tour) => [(tour as Tour).id, tour as Tour])));
    setLoading(false);
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );
  const ids = tab === "favorites" ? preferences.favorites : preferences.recent;
  const visible = ids.map((id) => tours[id]).filter(Boolean);
  return <SafeAreaView style={s.safe}><StatusBar style="dark" /><View style={s.header}><Pressable accessibilityLabel="Quay lại" onPress={() => router.back()} style={s.icon}><Ionicons name="arrow-back" size={22} color={travelColors.ink} /></Pressable><View style={{ flex: 1 }}><Text style={s.title}>Chuyến đi của bạn</Text><Text style={s.subtitle}>Lưu lại để lựa chọn khi thuận tiện</Text></View></View><View style={s.tabs}>{([['favorites', 'Yêu thích', 'heart-outline'], ['recent', 'Đã xem', 'time-outline']] as const).map(([value, label, icon]) => <Pressable key={value} onPress={() => setTab(value)} style={[s.tab, tab === value && s.tabActive]}><Ionicons name={icon} size={18} color={tab === value ? "white" : travelColors.primary} /><Text style={[s.tabText, tab === value && { color: "white" }]}>{label}</Text></Pressable>)}</View><ScrollView contentContainerStyle={s.content}>{loading ? <LoadingCards /> : visible.length ? <View style={{ gap: 16 }}>{visible.map((tour) => <TourCard key={tour.id} tour={tour} favorite={preferences.favorites.includes(tour.id)} compared={preferences.comparison.includes(tour.id)} onPress={() => router.push({ pathname: "/tour-detail", params: { id: tour.id } })} onFavorite={async () => setPreferences(await toggleFavorite(tour.id))} onCompare={async () => setPreferences(await toggleComparison(tour.id))} />)}</View> : <StatePanel icon={tab === "favorites" ? "heart-outline" : "time-outline"} title={tab === "favorites" ? "Chưa có tour yêu thích" : "Chưa xem tour nào"} message={tab === "favorites" ? "Chạm biểu tượng trái tim trên tour bạn muốn lưu." : "Các tour bạn mở gần đây sẽ xuất hiện tại đây."} actionLabel="Khám phá tour" onAction={() => router.push("/all-tours")} />}</ScrollView>{preferences.comparison.length >= 2 && <Pressable onPress={() => router.push("/compare-tours")} style={s.floating}><Ionicons name="git-compare-outline" size={20} color="white" /><Text style={s.floatingText}>So sánh {preferences.comparison.length} tour</Text></Pressable>}</SafeAreaView>;
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: travelColors.canvas }, header: { minHeight: 72, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "white", borderBottomWidth: 1, borderColor: travelColors.line }, icon: { width: 44, height: 44, borderRadius: 15, backgroundColor: travelColors.soft, alignItems: "center", justifyContent: "center" }, title: { color: travelColors.ink, fontSize: 20, fontWeight: "800" }, subtitle: { color: travelColors.muted, fontSize: 11, marginTop: 3 }, tabs: { flexDirection: "row", margin: 16, padding: 4, borderRadius: 18, backgroundColor: "#E7F1EC" }, tab: { flex: 1, minHeight: 46, borderRadius: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }, tabActive: { backgroundColor: travelColors.primary }, tabText: { color: travelColors.primary, fontWeight: "700" }, content: { paddingHorizontal: 16, paddingBottom: 100 }, floating: { position: "absolute", left: 20, right: 20, bottom: 20, minHeight: 54, borderRadius: 18, backgroundColor: travelColors.ink, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 }, floatingText: { color: "white", fontWeight: "800" } });
