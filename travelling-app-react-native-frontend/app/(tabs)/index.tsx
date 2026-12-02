import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import UserAvatar from "../../components/UserAvatar";
import { LoadingCards, StatePanel, travelColors, travelShadow } from "../../components/customer/CustomerUi";
import { getCurrentUser } from "../../services/authService";
import { formatMoney } from "../../services/formatters";
import { getUnreadCount } from "../../services/notificationService";
import { getTours, Tour } from "../../services/tourService";
import {
  getTravelPreferences,
  toggleFavorite,
  TravelPreferences,
} from "../../services/travelPreferences";

const HERO_FALLBACK =
  "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=85";

const categories = [
  { label: "Biển", value: "beach", icon: "sunny-outline" },
  { label: "Núi", value: "mountain", icon: "trail-sign-outline" },
  { label: "Di sản", value: "heritage", icon: "business-outline" },
  { label: "Gia đình", value: "family", icon: "people-outline" },
] as const;

const emptyPreferences: TravelPreferences = {
  favorites: [],
  recent: [],
  comparison: [],
};

export default function HomeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [tours, setTours] = useState<Tour[]>([]);
  const [preferences, setPreferences] = useState<TravelPreferences>(emptyPreferences);
  const [searchQuery, setSearchQuery] = useState("");
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    try {
      refresh ? setRefreshing(true) : setLoading(true);
      setError("");
      const [userData, tourData, storedPreferences] = await Promise.all([
        getCurrentUser(),
        getTours({ limit: 16, sortBy: "rating:desc", availableOnly: true }),
        getTravelPreferences(),
      ]);
      setUser(userData);
      setTours(tourData.results || []);
      setPreferences(storedPreferences);
      if (userData) {
        try {
          setUnreadNotifications(await getUnreadCount());
        } catch {
          setUnreadNotifications(0);
        }
      } else {
        setUnreadNotifications(0);
      }
    } catch (cause: any) {
      setError(cause?.response?.data?.message || "Không thể tải dữ liệu du lịch lúc này.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getCurrentUser(), getTravelPreferences()])
        .then(([userData, storedPreferences]) => {
          if (!active) return;
          setUser(userData);
          setPreferences(storedPreferences);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [])
  );

  const featured = tours[0];
  const topTours = tours.slice(1, 6);
  const valueTours = useMemo(
    () => [...tours].sort((a, b) => a.pricePerPerson - b.pricePerPerson).slice(0, 4),
    [tours]
  );
  const firstName = user?.name?.trim().split(/\s+/).pop() || "bạn";

  const openSearch = () => {
    router.push({
      pathname: "/all-tours",
      params: searchQuery.trim() ? { query: searchQuery.trim() } : {},
    });
    setSearchQuery("");
  };

  const openTour = (tour: Tour) => {
    router.push({ pathname: "/tour-detail", params: { id: tour.id } });
  };

  const favorite = async (tourId: string) => {
    setPreferences(await toggleFavorite(tourId));
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <StatusBar style="dark" />
      <View style={s.page}>
        <View style={s.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở trang cá nhân"
            onPress={() => router.push("/(tabs)/profile")}
            style={({ pressed }) => [s.profileButton, pressed && s.pressed]}
          >
            <UserAvatar name={user?.name} uri={user?.avatarUrl} size={46} />
            <View style={s.headerCopy}>
              <Text style={s.greeting}>Chào {firstName},</Text>
              <Text style={s.headerTitle}>Mình đi đâu tiếp?</Text>
            </View>
          </Pressable>

          {user ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mở thông báo"
              onPress={() => router.push("/(tabs)/notifications")}
              style={({ pressed }) => [s.headerIcon, pressed && s.pressed]}
            >
              <Ionicons name="notifications-outline" size={22} color={travelColors.ink} />
              {unreadNotifications > 0 && (
                <View style={s.notificationBadge}>
                  <Text style={s.notificationText}>
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </Text>
                </View>
              )}
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/login")}
              style={({ pressed }) => [s.loginButton, pressed && s.pressed]}
            >
              <Text style={s.loginText}>Đăng nhập</Text>
            </Pressable>
          )}
        </View>

        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={travelColors.primary}
            />
          }
        >
          <View style={s.searchShell}>
            <Ionicons name="search-outline" size={21} color={travelColors.primary} />
            <TextInput
              accessibilityLabel="Tìm kiếm điểm đến hoặc tour"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={openSearch}
              placeholder="Tìm điểm đến, tour, trải nghiệm"
              placeholderTextColor="#769087"
              returnKeyType="search"
              style={s.searchInput}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mở tìm kiếm nâng cao"
              onPress={openSearch}
              hitSlop={8}
              style={s.searchAction}
            >
              <Ionicons name="options-outline" size={20} color="white" />
            </Pressable>
          </View>

          {loading ? (
            <View style={s.heroSkeleton} />
          ) : featured ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Xem tour ${featured.name}`}
              onPress={() => openTour(featured)}
              style={({ pressed }) => [s.hero, pressed && s.pressed]}
            >
              <ImageBackground
                source={{ uri: featured.images?.[0] || HERO_FALLBACK }}
                style={s.heroImage}
                imageStyle={s.heroImageRadius}
              >
                <LinearGradient
                  colors={["rgba(4,28,25,0.04)", "rgba(4,28,25,0.82)"]}
                  locations={[0.25, 1]}
                  style={s.heroGradient}
                >
                  <View style={s.heroTopRow}>
                    <View style={s.heroTag}>
                      <Ionicons name="sparkles" size={14} color={travelColors.primaryDark} />
                      <Text style={s.heroTagText}>Gợi ý hôm nay</Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        preferences.favorites.includes(featured.id)
                          ? "Bỏ yêu thích"
                          : "Thêm vào yêu thích"
                      }
                      onPress={(event) => {
                        event.stopPropagation();
                        void favorite(featured.id);
                      }}
                      style={s.heroFavorite}
                    >
                      <Ionicons
                        name={preferences.favorites.includes(featured.id) ? "heart" : "heart-outline"}
                        size={21}
                        color={preferences.favorites.includes(featured.id) ? "#D93F63" : travelColors.ink}
                      />
                    </Pressable>
                  </View>

                  <View>
                    <Text style={s.heroDestination}>{featured.destination}</Text>
                    <Text style={s.heroTitle} numberOfLines={2}>{featured.name}</Text>
                    <View style={s.heroMetaRow}>
                      <View style={s.heroMeta}>
                        <Ionicons name="time-outline" size={15} color="white" />
                        <Text style={s.heroMetaText}>{featured.duration}</Text>
                      </View>
                      <View style={s.heroMeta}>
                        <Ionicons name="star" size={14} color="#FFD166" />
                        <Text style={s.heroMetaText}>{featured.rating || "Mới"}</Text>
                      </View>
                    </View>
                    <View style={s.heroFooter}>
                      <View>
                        <Text style={s.heroPriceLabel}>Từ</Text>
                        <Text style={s.heroPrice}>{formatMoney(featured.pricePerPerson)}</Text>
                      </View>
                      <View style={s.heroCta}>
                        <Text style={s.heroCtaText}>Xem hành trình</Text>
                        <Ionicons name="arrow-forward" size={17} color={travelColors.primaryDark} />
                      </View>
                    </View>
                  </View>
                </LinearGradient>
              </ImageBackground>
            </Pressable>
          ) : null}

          <View style={s.quickGrid}>
            <QuickAction
              icon="heart-outline"
              label="Yêu thích"
              caption={`${preferences.favorites.length} tour đã lưu`}
              onPress={() => router.push("/favorites")}
            />
            <QuickAction
              icon="git-compare-outline"
              label="So sánh"
              caption={`${preferences.comparison.length}/3 tour đang chọn`}
              onPress={() => router.push("/compare-tours")}
            />
            <QuickAction
              icon="time-outline"
              label="Đã xem"
              caption={`${preferences.recent.length} hành trình gần đây`}
              onPress={() => router.push("/favorites")}
            />
          </View>

          <SectionHeader
            title="Chọn theo cảm hứng"
            action="Tất cả tour"
            onPress={() => router.push("/all-tours")}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.categoryList}
          >
            {categories.map((category) => (
              <Pressable
                key={category.value}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: "/all-tours", params: { category: category.value } })
                }
                style={({ pressed }) => [s.category, pressed && s.pressed]}
              >
                <View style={s.categoryIcon}>
                  <Ionicons name={category.icon} size={22} color={travelColors.primary} />
                </View>
                <Text style={s.categoryLabel}>{category.label}</Text>
                <Ionicons name="arrow-forward" size={15} color={travelColors.muted} />
              </Pressable>
            ))}
          </ScrollView>

          <SectionHeader
            title="Được yêu thích gần đây"
            subtitle="Lịch khởi hành và số chỗ được cập nhật trực tiếp"
            action="Xem thêm"
            onPress={() => router.push("/all-tours")}
          />

          {error ? (
            <StatePanel
              icon="cloud-offline-outline"
              title="Chưa tải được hành trình"
              message={error}
              actionLabel="Thử lại"
              onAction={() => void load()}
            />
          ) : loading ? (
            <LoadingCards />
          ) : topTours.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.tourRail}
              snapToInterval={278}
              decelerationRate="fast"
            >
              {topTours.map((tour) => (
                <CompactTourCard
                  key={tour.id}
                  tour={tour}
                  favorite={preferences.favorites.includes(tour.id)}
                  onPress={() => openTour(tour)}
                  onFavorite={() => void favorite(tour.id)}
                />
              ))}
            </ScrollView>
          ) : (
            <StatePanel
              icon="map-outline"
              title="Chưa có tour để hiển thị"
              message="Các hành trình mới sẽ xuất hiện tại đây khi được mở bán."
              actionLabel="Tải lại"
              onAction={() => void load()}
            />
          )}

          {!loading && valueTours.length > 0 && (
            <View style={s.valueSection}>
              <View style={s.valueHeading}>
                <View style={s.valueIcon}>
                  <Ionicons name="pricetag-outline" size={21} color="white" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.valueTitle}>Đi xa với ngân sách gọn</Text>
                  <Text style={s.valueCaption}>Những tour có mức giá dễ bắt đầu nhất</Text>
                </View>
              </View>
              {valueTours.slice(0, 3).map((tour, index) => (
                <Pressable
                  key={tour.id}
                  accessibilityRole="button"
                  onPress={() => openTour(tour)}
                  style={({ pressed }) => [
                    s.valueRow,
                    index < Math.min(valueTours.length, 3) - 1 && s.valueRowBorder,
                    pressed && s.pressed,
                  ]}
                >
                  {tour.images?.[0] ? (
                    <Image source={{ uri: tour.images[0] }} style={s.valueImage} />
                  ) : (
                    <View style={[s.valueImage, s.imageFallback]}>
                      <Ionicons name="image-outline" size={22} color={travelColors.primary} />
                    </View>
                  )}
                  <View style={s.valueCopy}>
                    <Text style={s.valueTourName} numberOfLines={1}>{tour.name}</Text>
                    <Text style={s.valueDestination} numberOfLines={1}>{tour.destination}</Text>
                  </View>
                  <View style={s.valuePriceWrap}>
                    <Text style={s.valuePrice}>{formatMoney(tour.pricePerPerson)}</Text>
                    <Ionicons name="chevron-forward" size={17} color={travelColors.muted} />
                  </View>
                </Pressable>
              ))}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/all-tours", params: { budget: "4000000" } })}
                style={({ pressed }) => [s.valueButton, pressed && s.pressed]}
              >
                <Text style={s.valueButtonText}>Khám phá tour giá tốt</Text>
                <Ionicons name="arrow-forward" size={17} color="white" />
              </Pressable>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function SectionHeader({
  title,
  subtitle,
  action,
  onPress,
}: {
  title: string;
  subtitle?: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <View style={s.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={s.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={s.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8}>
        <Text style={s.sectionAction}>{action}</Text>
      </Pressable>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  caption,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  caption: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.quickAction, pressed && s.pressed]}
    >
      <View style={s.quickIcon}>
        <Ionicons name={icon} size={20} color={travelColors.primary} />
      </View>
      <Text style={s.quickLabel}>{label}</Text>
      <Text style={s.quickCaption} numberOfLines={2}>{caption}</Text>
    </Pressable>
  );
}

function CompactTourCard({
  tour,
  favorite,
  onPress,
  onFavorite,
}: {
  tour: Tour;
  favorite: boolean;
  onPress: () => void;
  onFavorite: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem tour ${tour.name}`}
      onPress={onPress}
      style={({ pressed }) => [s.tourCard, pressed && s.pressed]}
    >
      <View style={s.tourImageWrap}>
        {tour.images?.[0] ? (
          <Image source={{ uri: tour.images[0] }} style={s.tourImage} />
        ) : (
          <View style={[s.tourImage, s.imageFallback]}>
            <Ionicons name="image-outline" size={28} color={travelColors.primary} />
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={favorite ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
          onPress={(event) => {
            event.stopPropagation();
            onFavorite();
          }}
          style={s.cardFavorite}
        >
          <Ionicons
            name={favorite ? "heart" : "heart-outline"}
            size={20}
            color={favorite ? "#D93F63" : travelColors.ink}
          />
        </Pressable>
      </View>
      <View style={s.tourBody}>
        <Text style={s.tourDestination} numberOfLines={1}>{tour.destination}</Text>
        <Text style={s.tourName} numberOfLines={2}>{tour.name}</Text>
        <View style={s.tourMetaRow}>
          <View style={s.tourMeta}>
            <Ionicons name="time-outline" size={14} color={travelColors.muted} />
            <Text style={s.tourMetaText}>{tour.duration}</Text>
          </View>
          <View style={s.tourMeta}>
            <Ionicons name="star" size={14} color="#E98113" />
            <Text style={s.tourMetaText}>{tour.rating || "Mới"}</Text>
          </View>
        </View>
        <View style={s.tourFooter}>
          <View>
            <Text style={s.tourPrice}>{formatMoney(tour.pricePerPerson)}</Text>
            <Text style={s.tourPriceUnit}>mỗi người</Text>
          </View>
          <View style={s.cardArrow}>
            <Ionicons name="arrow-forward" size={17} color="white" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: travelColors.canvas },
  page: { flex: 1, width: "100%", maxWidth: 560, alignSelf: "center" },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 36, gap: 22 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  header: {
    minHeight: 76,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: travelColors.canvas,
  },
  profileButton: { minHeight: 54, flex: 1, flexDirection: "row", alignItems: "center", gap: 11 },
  headerCopy: { flex: 1 },
  greeting: { color: travelColors.muted, fontSize: 12, fontWeight: "600" },
  headerTitle: { color: travelColors.ink, fontSize: 20, lineHeight: 25, fontWeight: "900", marginTop: 1 },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: travelColors.surface,
    borderWidth: 1,
    borderColor: travelColors.line,
    ...travelShadow,
  },
  notificationBadge: {
    position: "absolute",
    top: -4,
    right: -3,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D93F63",
    borderWidth: 2,
    borderColor: travelColors.canvas,
  },
  notificationText: { color: "white", fontSize: 9, fontWeight: "900" },
  loginButton: { minHeight: 44, borderRadius: 15, backgroundColor: travelColors.primary, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  loginText: { color: "white", fontSize: 13, fontWeight: "800" },
  searchShell: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 16,
    paddingRight: 7,
    borderRadius: 20,
    backgroundColor: travelColors.surface,
    borderWidth: 1,
    borderColor: travelColors.line,
    ...travelShadow,
  },
  searchInput: { flex: 1, minHeight: 54, color: travelColors.ink, fontSize: 15 },
  searchAction: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: travelColors.primary },
  hero: { height: 330, borderRadius: 26, overflow: "hidden", ...travelShadow },
  heroImage: { flex: 1 },
  heroImageRadius: { borderRadius: 26 },
  heroGradient: { flex: 1, padding: 18, justifyContent: "space-between" },
  heroTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroTag: { minHeight: 34, borderRadius: 17, paddingHorizontal: 11, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(235,255,247,0.94)" },
  heroTagText: { color: travelColors.primaryDark, fontSize: 12, fontWeight: "800" },
  heroFavorite: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.94)" },
  heroDestination: { color: "#D8F6EA", fontSize: 13, fontWeight: "800", marginBottom: 5 },
  heroTitle: { maxWidth: "92%", color: "white", fontSize: 27, lineHeight: 32, fontWeight: "900" },
  heroMetaRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 10 },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  heroMetaText: { color: "white", fontSize: 12, fontWeight: "700" },
  heroFooter: { marginTop: 18, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  heroPriceLabel: { color: "#D8F6EA", fontSize: 11 },
  heroPrice: { color: "white", fontSize: 19, fontWeight: "900", marginTop: 2 },
  heroCta: { minHeight: 44, borderRadius: 15, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#E0F6EC" },
  heroCtaText: { color: travelColors.primaryDark, fontSize: 12, fontWeight: "900" },
  heroSkeleton: { height: 330, borderRadius: 26, backgroundColor: "#DFECE7" },
  quickGrid: { flexDirection: "row", gap: 10 },
  quickAction: { flex: 1, minHeight: 126, padding: 12, borderRadius: 20, backgroundColor: travelColors.surface, borderWidth: 1, borderColor: travelColors.line },
  quickIcon: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: travelColors.soft },
  quickLabel: { color: travelColors.ink, fontSize: 14, fontWeight: "900", marginTop: 11 },
  quickCaption: { color: travelColors.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  sectionHeader: { flexDirection: "row", alignItems: "flex-end", gap: 12, marginTop: 2 },
  sectionTitle: { color: travelColors.ink, fontSize: 20, lineHeight: 25, fontWeight: "900" },
  sectionSubtitle: { color: travelColors.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  sectionAction: { color: travelColors.primary, fontSize: 12, fontWeight: "800", paddingVertical: 4 },
  categoryList: { gap: 10, paddingRight: 8 },
  category: { width: 142, minHeight: 112, borderRadius: 20, padding: 13, backgroundColor: travelColors.surface, borderWidth: 1, borderColor: travelColors.line },
  categoryIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: travelColors.soft },
  categoryLabel: { flex: 1, color: travelColors.ink, fontSize: 15, fontWeight: "900", marginTop: 9 },
  tourRail: { gap: 14, paddingRight: 8, paddingBottom: 4 },
  tourCard: { width: 264, borderRadius: 22, overflow: "hidden", backgroundColor: travelColors.surface, borderWidth: 1, borderColor: travelColors.line, ...travelShadow },
  tourImageWrap: { height: 158, position: "relative" },
  tourImage: { width: "100%", height: "100%" },
  imageFallback: { alignItems: "center", justifyContent: "center", backgroundColor: travelColors.soft },
  cardFavorite: { position: "absolute", right: 11, top: 11, width: 42, height: 42, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.94)" },
  tourBody: { padding: 14 },
  tourDestination: { color: travelColors.primary, fontSize: 11, fontWeight: "800" },
  tourName: { minHeight: 43, color: travelColors.ink, fontSize: 17, lineHeight: 21, fontWeight: "900", marginTop: 4 },
  tourMetaRow: { flexDirection: "row", gap: 12, marginTop: 10 },
  tourMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  tourMetaText: { color: travelColors.muted, fontSize: 11, fontWeight: "600" },
  tourFooter: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 14 },
  tourPrice: { color: travelColors.primaryDark, fontSize: 17, fontWeight: "900" },
  tourPriceUnit: { color: travelColors.muted, fontSize: 10, marginTop: 2 },
  cardArrow: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: travelColors.primary },
  valueSection: { borderRadius: 24, padding: 16, backgroundColor: travelColors.surface, borderWidth: 1, borderColor: travelColors.line, ...travelShadow },
  valueHeading: { flexDirection: "row", alignItems: "center", gap: 11, marginBottom: 9 },
  valueIcon: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: travelColors.primary },
  valueTitle: { color: travelColors.ink, fontSize: 17, fontWeight: "900" },
  valueCaption: { color: travelColors.muted, fontSize: 11, marginTop: 3 },
  valueRow: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 10 },
  valueRowBorder: { borderBottomWidth: 1, borderBottomColor: travelColors.line },
  valueImage: { width: 52, height: 52, borderRadius: 15 },
  valueCopy: { flex: 1 },
  valueTourName: { color: travelColors.ink, fontSize: 13, fontWeight: "800" },
  valueDestination: { color: travelColors.muted, fontSize: 11, marginTop: 3 },
  valuePriceWrap: { flexDirection: "row", alignItems: "center", gap: 3 },
  valuePrice: { color: travelColors.primaryDark, fontSize: 12, fontWeight: "900" },
  valueButton: { minHeight: 50, marginTop: 12, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: travelColors.primary },
  valueButtonText: { color: "white", fontSize: 13, fontWeight: "900" },
});
