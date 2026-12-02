import React, { useCallback, useEffect, useState } from "react";
import { Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { searchTours, Tour } from "../services/tourService";
import { getTravelPreferences, toggleComparison, toggleFavorite, TravelPreferences } from "../services/travelPreferences";
import { LoadingCards, StatePanel, TourCard, travelColors, travelShadow } from "../components/customer/CustomerUi";

type Filters = { category: string; maxPrice?: number; maxDuration?: number; minRating?: number; sortBy: string };
const initialFilters: Filters = { category: "all", sortBy: "rating:desc" };
const categories = [
  ["all", "Tất cả", "apps-outline"], ["beach", "Biển", "sunny-outline"],
  ["mountain", "Núi", "trail-sign-outline"], ["heritage", "Di sản", "business-outline"],
  ["family", "Gia đình", "people-outline"], ["adventure", "Khám phá", "compass-outline"],
] as const;

export default function AllToursScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ query?: string; destination?: string; budget?: string; people?: string; date?: string }>();
  const [query, setQuery] = useState(params.query || params.destination || "");
  const [submittedQuery, setSubmittedQuery] = useState(params.query || params.destination || "");
  const [date, setDate] = useState<Date | null>(params.date ? new Date(params.date) : null);
  const [people, setPeople] = useState(Math.max(1, Number(params.people) || 1));
  const [filters, setFilters] = useState<Filters>({ ...initialFilters, maxPrice: params.budget ? Number(params.budget) : undefined });
  const [draft, setDraft] = useState(filters);
  const [tours, setTours] = useState<Tour[]>([]);
  const [preferences, setPreferences] = useState<TravelPreferences>({ favorites: [], recent: [], comparison: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showDate, setShowDate] = useState(false);

  const loadPreferences = useCallback(() => { getTravelPreferences().then(setPreferences); }, []);
  useFocusEffect(loadPreferences);

  const load = useCallback(async (refresh = false) => {
    try {
      refresh ? setRefreshing(true) : setLoading(true);
      setError("");
      const response = await searchTours({
        query: submittedQuery.trim() || undefined,
        category: filters.category === "all" ? undefined : filters.category,
        maxPrice: filters.maxPrice,
        maxDuration: filters.maxDuration,
        minRating: filters.minRating,
        date: date?.toISOString().slice(0, 10),
        people,
        availableOnly: true,
        sortBy: filters.sortBy,
        limit: 100,
      });
      setTours(response.results);
    } catch (cause: any) {
      setError(cause.response?.data?.message || "Không thể tải danh sách tour.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [date, filters, people, submittedQuery]);

  useEffect(() => { load(); }, [load]);

  const favorite = async (id: string) => setPreferences(await toggleFavorite(id));
  const submitSearch = () => {
    const next = query.trim();
    if (next === submittedQuery) void load();
    else setSubmittedQuery(next);
  };
  const compare = async (id: string) => {
    try { setPreferences(await toggleComparison(id)); }
    catch (cause: any) { setError(cause.message); }
  };

  const activeFilterCount = [filters.category !== "all", filters.maxPrice, filters.maxDuration, filters.minRating].filter(Boolean).length;
  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <StatusBar style="dark" />
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={s.iconButton}><Ionicons name="arrow-back" size={22} color={travelColors.ink} /></Pressable>
        <View style={{ flex: 1 }}><Text style={s.eyebrow}>KHÁM PHÁ</Text><Text style={s.title}>Tìm chuyến đi phù hợp</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Tour yêu thích" onPress={() => router.push("/favorites")} style={s.iconButton}><Ionicons name="heart-outline" size={22} color={travelColors.primary} /></Pressable>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[s.content, preferences.comparison.length > 0 && { paddingBottom: 110 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={travelColors.primary} />}
      >
        <View style={s.searchCard}>
          <View style={s.searchLine}><Ionicons name="search-outline" size={20} color={travelColors.primary} /><TextInput accessibilityLabel="Điểm đến hoặc tên tour" value={query} onChangeText={setQuery} onSubmitEditing={submitSearch} placeholder="Bạn muốn đi đâu?" placeholderTextColor="#82958E" returnKeyType="search" style={s.searchInput} /></View>
          <View style={s.quickRow}>
            <Pressable onPress={() => setShowDate(true)} style={s.quickField}><Ionicons name="calendar-outline" size={18} color={travelColors.primary} /><View><Text style={s.quickLabel}>Ngày đi</Text><Text style={s.quickValue}>{date ? date.toLocaleDateString("vi-VN") : "Bất kỳ"}</Text></View></Pressable>
            <View style={s.divider} />
            <View style={s.quickField}><Ionicons name="people-outline" size={18} color={travelColors.primary} /><View style={{ flex: 1 }}><Text style={s.quickLabel}>Số khách</Text><View style={s.counter}><Pressable accessibilityLabel="Giảm số khách" onPress={() => setPeople(Math.max(1, people - 1))} hitSlop={8}><Ionicons name="remove-circle-outline" size={22} color={travelColors.primary} /></Pressable><Text style={s.quickValue}>{people}</Text><Pressable accessibilityLabel="Tăng số khách" onPress={() => setPeople(Math.min(100, people + 1))} hitSlop={8}><Ionicons name="add-circle-outline" size={22} color={travelColors.primary} /></Pressable></View></View></View>
          </View>
          <Pressable accessibilityRole="button" onPress={submitSearch} style={s.primaryButton}><Ionicons name="search" size={18} color="white" /><Text style={s.primaryText}>Tìm tour còn chỗ</Text></Pressable>
        </View>

        <View style={s.toolbar}><View><Text style={s.resultTitle}>{loading ? "Đang tìm..." : `${tours.length} tour phù hợp`}</Text><Text style={s.resultCaption}>Giá, lịch và số chỗ được cập nhật từ hệ thống</Text></View><Pressable accessibilityRole="button" onPress={() => { setDraft(filters); setShowFilters(true); }} style={s.filterButton}><Ionicons name="options-outline" size={20} color={travelColors.primary} />{activeFilterCount > 0 && <View style={s.badge}><Text style={s.badgeText}>{activeFilterCount}</Text></View>}</Pressable></View>
        {error ? <StatePanel icon="cloud-offline-outline" title="Chưa tải được dữ liệu" message={error} actionLabel="Thử lại" onAction={() => load()} /> : loading ? <LoadingCards /> : tours.length ? <View style={{ gap: 16 }}>{tours.map((tour) => <TourCard key={tour.id} tour={tour} favorite={preferences.favorites.includes(tour.id)} compared={preferences.comparison.includes(tour.id)} onPress={() => router.push({ pathname: "/tour-detail", params: { id: tour.id } })} onFavorite={() => favorite(tour.id)} onCompare={() => compare(tour.id)} />)}</View> : <StatePanel icon="map-outline" title="Chưa có tour phù hợp" message="Hãy thử bỏ ngày đi, tăng ngân sách hoặc chọn điểm đến khác." actionLabel="Xóa bộ lọc" onAction={() => { setQuery(""); setSubmittedQuery(""); setDate(null); setPeople(1); setFilters(initialFilters); }} />}
      </ScrollView>

      {preferences.comparison.length > 0 && <View style={s.compareBar}><View><Text style={s.compareTitle}>Đang chọn {preferences.comparison.length}/3 tour</Text><Text style={s.compareCaption}>Đặt cạnh nhau để chọn dễ hơn</Text></View><Pressable accessibilityRole="button" disabled={preferences.comparison.length < 2} onPress={() => router.push("/compare-tours")} style={[s.compareButton, preferences.comparison.length < 2 && { opacity: 0.45 }]}><Ionicons name="git-compare-outline" size={18} color="white" /><Text style={s.compareButtonText}>So sánh</Text></Pressable></View>}

      {showDate && <DateTimePicker value={date || new Date()} minimumDate={new Date()} mode="date" onChange={(_, selected) => { if (Platform.OS !== "ios") setShowDate(false); if (selected) setDate(selected); }} />}
      <Modal visible={showFilters} transparent animationType="slide" onRequestClose={() => setShowFilters(false)}>
        <View style={s.scrim}><View style={s.sheet}><View style={s.sheetHeader}><Text style={s.sheetTitle}>Bộ lọc tour</Text><Pressable accessibilityLabel="Đóng bộ lọc" onPress={() => setShowFilters(false)} style={s.iconButton}><Ionicons name="close" size={23} color={travelColors.ink} /></Pressable></View><ScrollView contentContainerStyle={s.sheetContent}>
          <Text style={s.label}>Loại chuyến đi</Text><View style={s.chips}>{categories.map(([value, label, icon]) => <Pressable key={value} onPress={() => setDraft({ ...draft, category: value })} style={[s.chip, draft.category === value && s.chipActive]}><Ionicons name={icon} size={17} color={draft.category === value ? "white" : travelColors.primary} /><Text style={[s.chipText, draft.category === value && { color: "white" }]}>{label}</Text></Pressable>)}</View>
          <Text style={s.label}>Ngân sách mỗi người</Text><View style={s.chips}>{[[undefined, "Bất kỳ"], [4000000, "Đến 4 triệu"], [5000000, "Đến 5 triệu"], [7000000, "Đến 7 triệu"]].map(([value, label]) => <Pressable key={String(value)} onPress={() => setDraft({ ...draft, maxPrice: value as number | undefined })} style={[s.chip, draft.maxPrice === value && s.chipActive]}><Text style={[s.chipText, draft.maxPrice === value && { color: "white" }]}>{label}</Text></Pressable>)}</View>
          <Text style={s.label}>Thời lượng</Text><View style={s.chips}>{[[undefined, "Bất kỳ"], [3, "Tối đa 3 ngày"], [5, "Tối đa 5 ngày"]].map(([value, label]) => <Pressable key={String(value)} onPress={() => setDraft({ ...draft, maxDuration: value as number | undefined })} style={[s.chip, draft.maxDuration === value && s.chipActive]}><Text style={[s.chipText, draft.maxDuration === value && { color: "white" }]}>{label}</Text></Pressable>)}</View>
          <Text style={s.label}>Đánh giá</Text><View style={s.chips}>{[[undefined, "Tất cả"], [4, "Từ 4 sao"], [4.5, "Từ 4,5 sao"]].map(([value, label]) => <Pressable key={String(value)} onPress={() => setDraft({ ...draft, minRating: value as number | undefined })} style={[s.chip, draft.minRating === value && s.chipActive]}><Ionicons name="star" size={15} color={draft.minRating === value ? "white" : "#E98113"} /><Text style={[s.chipText, draft.minRating === value && { color: "white" }]}>{label}</Text></Pressable>)}</View>
          <Text style={s.label}>Sắp xếp</Text><View style={s.chips}>{[["rating:desc", "Đánh giá tốt"], ["pricePerPerson:asc", "Giá thấp"], ["pricePerPerson:desc", "Giá cao"]].map(([value, label]) => <Pressable key={value} onPress={() => setDraft({ ...draft, sortBy: value })} style={[s.chip, draft.sortBy === value && s.chipActive]}><Text style={[s.chipText, draft.sortBy === value && { color: "white" }]}>{label}</Text></Pressable>)}</View>
        </ScrollView><View style={s.sheetFooter}><Pressable onPress={() => setDraft(initialFilters)} style={s.secondaryButton}><Text style={s.secondaryText}>Đặt lại</Text></Pressable><Pressable onPress={() => { setFilters(draft); setShowFilters(false); }} style={s.applyButton}><Text style={s.primaryText}>Áp dụng</Text></Pressable></View></View></View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: travelColors.canvas }, header: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, backgroundColor: "rgba(255,255,255,0.96)", borderBottomWidth: 1, borderColor: travelColors.line }, iconButton: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: travelColors.soft }, eyebrow: { color: travelColors.primary, fontSize: 10, letterSpacing: 1.4, fontWeight: "800" }, title: { color: travelColors.ink, fontSize: 20, fontWeight: "800", marginTop: 2 }, content: { padding: 16, gap: 18, paddingBottom: 34 },
  searchCard: { backgroundColor: "white", borderRadius: 24, padding: 16, gap: 14, borderWidth: 1, borderColor: travelColors.line, ...travelShadow }, searchLine: { minHeight: 50, borderRadius: 16, backgroundColor: "#F4F8F6", flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 }, searchInput: { flex: 1, minHeight: 48, color: travelColors.ink, fontSize: 16 }, quickRow: { flexDirection: "row", alignItems: "stretch" }, quickField: { flex: 1, minHeight: 54, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 4 }, divider: { width: 1, backgroundColor: travelColors.line, marginHorizontal: 8 }, quickLabel: { fontSize: 11, color: travelColors.muted }, quickValue: { fontSize: 13, color: travelColors.ink, fontWeight: "700", marginTop: 2 }, counter: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 2 }, primaryButton: { minHeight: 50, backgroundColor: travelColors.primary, borderRadius: 16, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 }, primaryText: { color: "white", fontSize: 14, fontWeight: "800" },
  toolbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, resultTitle: { color: travelColors.ink, fontSize: 17, fontWeight: "800" }, resultCaption: { color: travelColors.muted, fontSize: 11, marginTop: 3 }, filterButton: { width: 48, height: 48, borderRadius: 16, backgroundColor: "white", borderWidth: 1, borderColor: travelColors.line, alignItems: "center", justifyContent: "center" }, badge: { position: "absolute", right: -4, top: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: travelColors.warning, alignItems: "center", justifyContent: "center" }, badgeText: { color: "white", fontSize: 10, fontWeight: "800" },
  compareBar: { position: "absolute", left: 12, right: 12, bottom: 12, minHeight: 74, borderRadius: 22, backgroundColor: travelColors.ink, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", ...travelShadow }, compareTitle: { color: "white", fontSize: 14, fontWeight: "800" }, compareCaption: { color: "#B8D1C9", fontSize: 11, marginTop: 3 }, compareButton: { minHeight: 46, paddingHorizontal: 15, borderRadius: 15, backgroundColor: travelColors.primary, flexDirection: "row", alignItems: "center", gap: 7 }, compareButtonText: { color: "white", fontWeight: "800" },
  scrim: { flex: 1, backgroundColor: "rgba(9,36,31,0.52)", justifyContent: "flex-end" }, sheet: { maxHeight: "90%", backgroundColor: "white", borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" }, sheetHeader: { minHeight: 64, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, borderBottomWidth: 1, borderColor: travelColors.line }, sheetTitle: { flex: 1, color: travelColors.ink, fontSize: 20, fontWeight: "800" }, sheetContent: { padding: 18, gap: 12 }, label: { color: travelColors.ink, fontSize: 14, fontWeight: "800", marginTop: 8 }, chips: { flexDirection: "row", flexWrap: "wrap", gap: 9 }, chip: { minHeight: 44, borderRadius: 15, borderWidth: 1, borderColor: travelColors.line, paddingHorizontal: 13, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" }, chipActive: { backgroundColor: travelColors.primary, borderColor: travelColors.primary }, chipText: { color: travelColors.ink, fontSize: 13, fontWeight: "600" }, sheetFooter: { flexDirection: "row", gap: 12, padding: 16, borderTopWidth: 1, borderColor: travelColors.line }, secondaryButton: { flex: 1, minHeight: 50, borderRadius: 16, backgroundColor: travelColors.soft, alignItems: "center", justifyContent: "center" }, secondaryText: { color: travelColors.primaryDark, fontWeight: "800" }, applyButton: { flex: 2, minHeight: 50, borderRadius: 16, backgroundColor: travelColors.primary, alignItems: "center", justifyContent: "center" },
});
