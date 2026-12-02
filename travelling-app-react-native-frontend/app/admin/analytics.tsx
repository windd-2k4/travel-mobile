import React, { useCallback, useRef, useState } from "react";
import {
  DimensionValue,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../../services/api";
import { getCurrentUser } from "../../services/authService";
import { getUsers } from "../../services/userService";
import { HotelsResponse } from "../../services/hotelService";
import { ReviewsResponse } from "../../services/reviewService";
import {
  getServices,
  ServicesResponse,
  ServiceType,
} from "../../services/serviceService";
import {
  AdminPage,
  AdminLoading,
  adminColors as C,
  adminShadow,
} from "../../components/admin/AdminMobileUi";

type Analytics = {
  users: number;
  hotels: HotelsResponse;
  services: ServicesResponse;
  reviews: ReviewsResponse;
};
type Icon = keyof typeof Ionicons.glyphMap;
const serviceLabels: { type: ServiceType; title: string; icon: Icon }[] = [
  { type: "transport", title: "Vận chuyển", icon: "car-outline" },
  { type: "food", title: "Ẩm thực", icon: "restaurant-outline" },
  { type: "guide", title: "Hướng dẫn", icon: "flag-outline" },
  { type: "ticket", title: "Vé tham quan", icon: "ticket-outline" },
  { type: "other", title: "Khác", icon: "cube-outline" },
];
function CountBar({
  title,
  count,
  total,
}: {
  title: string;
  count: number;
  total: number;
}) {
  return (
    <View style={s.barRow}>
      <Text style={s.barLabel}>{title}</Text>
      <View style={s.track}>
        <View
          style={[
            s.fill,
            {
              width: ((count / Math.max(1, total)) * 100 +
                "%") as DimensionValue,
            },
          ]}
        />
      </View>
      <Text style={s.barCount}>{count}</Text>
    </View>
  );
}
export default function AdminAnalyticsScreen() {
  const router = useRouter(),
    sequence = useRef(0);
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true),
    [refreshing, setRefreshing] = useState(false),
    [error, setError] = useState("");
  const load = useCallback(
    async (refresh = false) => {
      const request = ++sequence.current;
      setLoading(!refresh);
      setRefreshing(refresh);
      setError("");
      try {
        const user = await getCurrentUser();
        if (request !== sequence.current) return;
        if (!user) {
          router.replace("/login");
          return;
        }
        if (user.role !== "admin") {
          router.replace("/(tabs)");
          return;
        }
        // Admin analytics bypasses the public review cache, whose key omits page/limit.
        const [users, hotels, services, reviews] = await Promise.all([
          getUsers({ limit: 1 }),
          api.get<HotelsResponse>("/hotels", {
            params: { limit: 5, sortBy: "rating:desc" },
            timeout: 20000,
          }),
          getServices({ limit: 1000 }),
          api.get<ReviewsResponse>("/reviews", {
            params: { limit: 1000, sortBy: "createdAt:desc" },
            timeout: 20000,
          }),
        ]);
        if (request === sequence.current)
          setData({
            users: users.totalResults,
            hotels: hotels.data,
            services,
            reviews: reviews.data,
          });
      } catch {
        if (request === sequence.current)
          setError("Chưa tải được phân tích. Vui lòng thử lại.");
      } finally {
        if (request === sequence.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [router],
  );
  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        sequence.current++;
      };
    }, [load]),
  );
  const reviews = data?.reviews.results || [],
    services = data?.services.results || [];
  const average = reviews.length
    ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length
    : 0;
  const stats: { title: string; value: number; icon: Icon; path: string }[] =
    data
      ? [
          {
            title: "Khách hàng",
            value: data.users,
            icon: "people-outline",
            path: "/admin/users",
          },
          {
            title: "Khách sạn",
            value: data.hotels.totalResults,
            icon: "bed-outline",
            path: "/admin/hotels",
          },
          {
            title: "Dịch vụ",
            value: data.services.totalResults,
            icon: "briefcase-outline",
            path: "/admin/services",
          },
          {
            title: "Đánh giá",
            value: data.reviews.totalResults,
            icon: "star-outline",
            path: "/admin/reviews",
          },
        ]
      : [];
  return (
    <AdminPage
      title="Phân tích"
      subtitle="Đánh giá và chất lượng dịch vụ"
      refreshing={refreshing}
      onRefresh={() => load(true)}
    >
      <View style={s.content}>
        {!!error && (
          <View accessibilityRole="alert" style={s.error}>
            <Text style={s.body}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => load()}
              style={s.textButton}
            >
              <Text style={s.link}>Thử lại</Text>
            </Pressable>
          </View>
        )}
        {loading ? (
          <AdminLoading label="Đang tổng hợp phân tích…" />
        ) : (
          data && (
            <>
              <Text style={s.caption}>Tổng số hiện tại của hệ thống</Text>
              <View style={s.grid}>
                {[0, 2].map((start) => (
                  <View key={start} style={s.gridRow}>
                    {stats.slice(start, start + 2).map((item) => (
                      <Pressable
                        key={item.title}
                        accessibilityRole="button"
                        accessibilityLabel={item.title + ": " + item.value}
                        onPress={() => router.push(item.path as never)}
                        style={({ pressed }) => [s.stat, pressed && s.pressed]}
                      >
                        <View style={s.icon}>
                          <Ionicons
                            name={item.icon}
                            size={20}
                            color={C.primary}
                          />
                        </View>
                        <View>
                          <Text style={s.statValue}>{item.value}</Text>
                          <Text style={s.caption}>{item.title}</Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </View>
              <View style={s.panel}>
                <View style={s.between}>
                  <View style={{ flex: 1 }}>
                    <Text accessibilityRole="header" style={s.title}>
                      Chất lượng trải nghiệm
                    </Text>
                    <Text style={s.caption}>
                      Từ {reviews.length} đánh giá{" "}
                      {reviews.length < data.reviews.totalResults
                        ? "gần nhất"
                        : ""}
                    </Text>
                  </View>
                  <Text style={s.rating}>
                    {reviews.length
                      ? average.toLocaleString("vi-VN", {
                          maximumFractionDigits: 1,
                        })
                      : "—"}
                    <Text style={s.outOf}> /5</Text>
                  </Text>
                </View>
                <View style={s.divider} />
                {[5, 4, 3, 2, 1].map((star) => (
                  <CountBar
                    key={star}
                    title={star + " sao"}
                    count={
                      reviews.filter((review) => review.rating === star).length
                    }
                    total={reviews.length}
                  />
                ))}
                {!reviews.length && (
                  <Text style={s.note}>Chưa có đánh giá để tính điểm.</Text>
                )}
                {reviews.length < data.reviews.totalResults && (
                  <Text style={s.note}>
                    Phân bổ và điểm trung bình dựa trên tối đa 1.000 đánh giá
                    mới nhất, không đại diện toàn bộ lịch sử.
                  </Text>
                )}
              </View>
              <View style={s.panel}>
                <Text accessibilityRole="header" style={s.title}>
                  Đánh giá theo loại
                </Text>
                <CountBar
                  title="Tour du lịch"
                  count={reviews.filter((r) => r.targetType === "tour").length}
                  total={reviews.length}
                />
                <CountBar
                  title="Khách sạn"
                  count={reviews.filter((r) => r.targetType === "hotel").length}
                  total={reviews.length}
                />
              </View>
              <View style={s.panel}>
                <Text accessibilityRole="header" style={s.title}>
                  Phân loại dịch vụ
                </Text>
                {serviceLabels.map((item) => (
                  <View key={item.type} style={s.serviceRow}>
                    <Ionicons name={item.icon} size={17} color={C.primary} />
                    <View style={{ flex: 1 }}>
                      <CountBar
                        title={item.title}
                        count={
                          services.filter(
                            (service) => service.type === item.type,
                          ).length
                        }
                        total={services.length}
                      />
                    </View>
                  </View>
                ))}
                <Text style={s.note}>
                  Phân bổ từ {services.length} dịch vụ đã tải
                  {services.length < data.services.totalResults
                    ? " (tối đa 1.000 dịch vụ)"
                    : ""}
                  .
                </Text>
              </View>
              <View style={s.panel}>
                <View style={s.between}>
                  <Text accessibilityRole="header" style={s.title}>
                    Khách sạn nổi bật
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push("/admin/hotels")}
                    style={s.textButton}
                  >
                    <Text style={s.link}>Xem tất cả</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={13}
                      color={C.primary}
                    />
                  </Pressable>
                </View>
                {data.hotels.results.map((hotel, index) => (
                  <Pressable
                    key={hotel.id}
                    accessibilityRole="button"
                    accessibilityLabel={"Quản lý khách sạn " + hotel.name}
                    onPress={() => router.push("/admin/hotels")}
                    style={({ pressed }) => [s.hotel, pressed && s.pressed]}
                  >
                    <View style={s.rank}>
                      <Text style={s.link}>{index + 1}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={s.hotelName}>{hotel.name}</Text>
                      <Text style={s.caption}>{hotel.city}</Text>
                    </View>
                    <View style={s.score}>
                      <Ionicons name="star" size={13} color="#A96E0A" />
                      <Text style={s.scoreText}>
                        {hotel.rating.toLocaleString("vi-VN", {
                          maximumFractionDigits: 1,
                        })}
                      </Text>
                    </View>
                  </Pressable>
                ))}
                {!data.hotels.results.length && (
                  <Text style={s.note}>Chưa có khách sạn.</Text>
                )}
                <Text style={s.note}>Xếp theo điểm trên hồ sơ khách sạn.</Text>
              </View>
            </>
          )
        )}
      </View>
    </AdminPage>
  );
}
const s = StyleSheet.create({
  content: { padding: 16, paddingTop: 6, gap: 14 },
  caption: { fontSize: 11, lineHeight: 17, color: C.muted },
  body: { fontSize: 13, lineHeight: 20, color: C.ink },
  note: { fontSize: 11, lineHeight: 17, color: C.muted, marginTop: 6 },
  grid: { gap: 8 },
  gridRow: { flexDirection: "row", gap: 8 },
  stat: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "white",
    ...adminShadow,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: C.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  panel: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: "white",
    ...adminShadow,
  },
  title: { fontSize: 16, fontWeight: "700", color: C.ink, letterSpacing: -0.3 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  rating: {
    fontSize: 30,
    fontWeight: "800",
    color: C.primary,
    fontVariant: ["tabular-nums"],
  },
  outOf: { fontSize: 13, fontWeight: "500", color: C.muted },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 10 },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 28,
  },
  barLabel: { width: 85, fontSize: 12, color: C.muted },
  track: {
    height: 6,
    flex: 1,
    borderRadius: 4,
    backgroundColor: "#EAF4EE",
    overflow: "hidden",
  },
  fill: { height: "100%", backgroundColor: "#00A782", borderRadius: 4 },
  barCount: {
    minWidth: 22,
    fontSize: 12,
    fontWeight: "600",
    color: C.ink,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  serviceRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  link: { fontSize: 12, fontWeight: "600", color: C.primary },
  textButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  hotel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  rank: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: C.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  hotelName: { fontSize: 13, fontWeight: "600", color: C.ink, lineHeight: 19 },
  score: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: "#FFF5DD",
  },
  scoreText: { fontSize: 12, fontWeight: "600", color: "#91610E" },
  pressed: { opacity: 0.65 },
  error: { padding: 12, borderRadius: 16, backgroundColor: "#FFF0ED" },
});
