import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { getCurrentUser } from "../../services/authService";
import {
  DashboardData,
  DashboardPeriod,
  getDashboard,
} from "../../services/dashboardService";
import { colors as C } from "../../components/admin/dashboardStyles";
import {
  money,
  statusLabels,
  statusColors,
} from "../../components/admin/DashboardCharts";
import MobileRevenueChart from "../../components/admin/MobileRevenueChart";

type Icon = keyof typeof Ionicons.glyphMap;

export default function AdminStatisticsScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const wide = width >= 1000 && height >= 600;
  const [period, setPeriod] = useState<DashboardPeriod>("30");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showMonths, setShowMonths] = useState(false);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(
    async (refresh = false) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setError("");
      setRefreshing(refresh);
      setLoading(!refresh);
      if (!refresh) setData(null);
      try {
        const user = await getCurrentUser();
        if (controller.signal.aborted) return;
        if (!user) {
          router.replace("/login");
          return;
        }
        if (user.role !== "admin") {
          router.replace("/(tabs)");
          return;
        }
        const result = await getDashboard(period, controller.signal);
        if (!controller.signal.aborted) setData(result);
      } catch (cause) {
        if (!axios.isCancel(cause) && !controller.signal.aborted)
          setError(
            "Chưa tải được báo cáo. Vui lòng kiểm tra kết nối và thử lại."
          );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [period, router]
  );
  useFocusEffect(
    useCallback(() => {
      load();
      return () => request.current?.abort();
    }, [load])
  );
  const periodLabel =
    period === "all" ? "Toàn bộ thời gian" : `${period} ngày gần đây`;
  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/admin");
  const catalog: { label: string; value: string; icon: Icon; path: string }[] =
    data
      ? [
          {
            label: "Tài khoản",
            value: String(data.catalog.users),
            icon: "people-outline",
            path: "/admin/users",
          },
          {
            label: "Tour du lịch",
            value: String(data.catalog.tours),
            icon: "map-outline",
            path: "/all-tours",
          },
          {
            label: "Khách sạn",
            value: String(data.catalog.hotels),
            icon: "bed-outline",
            path: "/admin/hotels",
          },
          {
            label: "Dịch vụ",
            value: String(data.catalog.services),
            icon: "briefcase-outline",
            path: "/admin/services",
          },
          {
            label: "Đánh giá",
            value: String(data.catalog.reviews),
            icon: "chatbox-ellipses-outline",
            path: "/admin/reviews",
          },
          {
            label: "Điểm trung bình",
            value: data.catalog.reviews
              ? `${data.catalog.rating.toLocaleString("vi-VN", {
                  maximumFractionDigits: 1,
                })}/5`
              : "—",
            icon: "star-outline",
            path: "/admin/reviews",
          },
        ]
      : [];

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom", "left", "right"]}>
      <StatusBar style="dark" />
      <View
        style={[s.header, landscape && { minHeight: 52, paddingVertical: 2 }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại tổng quan"
          onPress={back}
          style={({ pressed }) => [s.iconButton, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="arrow-back" size={23} color={C.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={s.headerTitle}>
            Báo cáo
          </Text>
          <Text style={s.caption}>Hoạt động du lịch</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Làm mới báo cáo"
          disabled={loading || refreshing}
          onPress={() => load(true)}
          style={({ pressed }) => [
            s.iconButton,
            { opacity: loading ? 0.4 : pressed ? 0.6 : 1 },
          ]}
        >
          {refreshing ? (
            <ActivityIndicator color={C.teal} />
          ) : (
            <Ionicons name="refresh-outline" size={22} color={C.teal} />
          )}
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={C.teal}
          />
        }
      >
        <View style={s.filter}>
          <View style={s.periods}>
            {(["30", "90", "all"] as DashboardPeriod[]).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: value === period }}
                onPress={() => setPeriod(value)}
                style={({ pressed }) => [
                  s.period,
                  value === period && s.activePeriod,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Text
                  style={[s.periodText, value === period && { color: C.teal }]}
                >
                  {value === "all" ? "Tất cả" : `${value} ngày`}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.caption}>{periodLabel} · Theo ngày tạo đơn</Text>
        </View>
        {!!error && (
          <View accessibilityRole="alert" style={s.error}>
            <Ionicons name="alert-circle-outline" size={21} color={C.danger} />
            <View style={{ flex: 1 }}>
              <Text style={s.errorText}>{error}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => load()}
                style={s.retry}
              >
                <Text style={s.link}>Thử lại</Text>
              </Pressable>
            </View>
          </View>
        )}
        {loading ? (
          <View accessibilityLabel="Đang tải báo cáo" style={{ gap: 16 }}>
            <View style={[s.skeleton, { height: 188 }]} />
            <View style={s.gridRow}>
              <View style={[s.skeleton, { flex: 1, height: 110 }]} />
              <View style={[s.skeleton, { flex: 1, height: 110 }]} />
            </View>
            <View style={[s.skeleton, { height: 220 }]} />
            <Text style={s.caption}>Đang tổng hợp dữ liệu…</Text>
          </View>
        ) : (
          data && (
            <>
              <View
                style={[
                  s.financialRow,
                  (wide || landscape) && { flexDirection: "row" },
                ]}
              >
                <View
                  style={[s.moneyCard, (wide || landscape) && { flex: 1.3 }]}
                >
                  <View style={s.between}>
                    <Text style={s.moneyLabel}>Tiền đã thanh toán</Text>
                    <Ionicons name="wallet-outline" size={23} color="#D5EBE3" />
                  </View>
                  <Text style={s.moneyValue}>{money(data.summary.paid)}</Text>
                  <Text style={s.moneyNote}>
                    Đơn đã thanh toán, không gồm đơn hủy
                  </Text>
                  <View style={s.divider} />
                  <View style={s.between}>
                    <Text style={s.moneyNote}>Giá trị đặt tour</Text>
                    <Text style={s.booked}>{money(data.summary.booked)}</Text>
                  </View>
                  <Text style={s.moneyNote}>
                    Giá trị đặt tour gồm cả đơn chưa thanh toán.
                  </Text>
                </View>
                <View style={[s.summary, (wide || landscape) && { flex: 1 }]}>
                  <View style={s.summaryItem}>
                    <Ionicons
                      name="receipt-outline"
                      size={21}
                      color={C.muted}
                    />
                    <Text style={s.summaryNumber}>{data.summary.bookings}</Text>
                    <Text style={s.body}>Đơn đặt tour</Text>
                  </View>
                  <View style={s.summaryDivider} />
                  <View style={s.summaryItem}>
                    <Ionicons name="people-outline" size={21} color={C.muted} />
                    <Text style={s.summaryNumber}>
                      {data.summary.travelers}
                    </Text>
                    <Text style={s.body}>Lượt khách</Text>
                    <Text style={s.caption}>Không gồm đơn hủy</Text>
                  </View>
                </View>
              </View>
              {!data.summary.bookings && (
                <View style={s.empty}>
                  <Ionicons
                    name="file-tray-outline"
                    size={24}
                    color={C.muted}
                  />
                  <Text style={s.body}>
                    Chưa có đơn đặt tour trong thời gian này.
                  </Text>
                  <Text style={s.caption}>
                    Bạn có thể đổi khoảng thời gian ở phía trên.
                  </Text>
                </View>
              )}
              <View style={[s.columns, wide && { flexDirection: "row" }]}>
                <View style={[{ minWidth: 0 }, wide && { flex: 1 }]}>
                  <Text accessibilityRole="header" style={s.sectionTitle}>
                    Trạng thái đặt tour
                  </Text>
                  <Text style={s.sectionCaption}>
                    {periodLabel} · {data.summary.bookings} đơn
                  </Text>
                  <View style={s.panel}>
                    {data.statuses.map((item, index) => (
                      <Pressable
                        key={item.status}
                        accessibilityRole="button"
                        accessibilityLabel={`${statusLabels[item.status]}: ${
                          item.count
                        } đơn. Xem danh sách toàn hệ thống`}
                        onPress={() =>
                          router.push({
                            pathname: "/admin/bookings",
                            params: { status: item.status },
                          })
                        }
                        style={({ pressed }) => [
                          s.statusItem,
                          index > 0 && s.borderTop,
                          pressed && { opacity: 0.65 },
                        ]}
                      >
                        <View style={s.between}>
                          <View style={s.row}>
                            <View
                              style={[
                                s.dot,
                                {
                                  backgroundColor:
                                    statusColors[item.status].bar,
                                },
                              ]}
                            />
                            <Text style={s.body}>
                              {statusLabels[item.status]}
                            </Text>
                          </View>
                          <View style={s.row}>
                            <Text style={s.statusNumber}>{item.count}</Text>
                            <Text style={s.percent}>
                              {data.summary.bookings
                                ? Math.round(
                                    (item.count / data.summary.bookings) * 100
                                  )
                                : 0}
                              %
                            </Text>
                            <Ionicons
                              name="chevron-forward"
                              size={16}
                              color={C.muted}
                            />
                          </View>
                        </View>
                        <View style={s.progressTrack}>
                          <View
                            style={{
                              width: `${
                                data.summary.bookings
                                  ? (item.count / data.summary.bookings) * 100
                                  : 0
                              }%`,
                              height: 4,
                              backgroundColor: statusColors[item.status].bar,
                              borderRadius: 3,
                            }}
                          />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={s.footnote}>
                    Chạm trạng thái để mở danh sách đơn toàn hệ thống.
                  </Text>
                </View>
                <View style={[{ minWidth: 0 }, wide && { flex: 1 }]}>
                  <Text accessibilityRole="header" style={s.sectionTitle}>
                    Tổng quan hệ thống
                  </Text>
                  <Text style={s.sectionCaption}>
                    Tổng số hiện tại · không phụ thuộc bộ lọc
                  </Text>
                  <View style={s.catalogGrid}>
                    {[0, 2, 4].map((start) => (
                      <View key={start} style={s.gridRow}>
                        {catalog.slice(start, start + 2).map((item) => (
                          <Pressable
                            key={item.label}
                            accessibilityRole="button"
                            accessibilityLabel={`${item.label}: ${item.value}`}
                            onPress={() => router.push(item.path as never)}
                            style={({ pressed }) => [
                              s.catalogCard,
                              pressed && { opacity: 0.65 },
                            ]}
                          >
                            <Ionicons
                              name={item.icon}
                              size={22}
                              color={C.teal}
                            />
                            <Text style={s.catalogValue}>{item.value}</Text>
                            <Text style={s.body}>{item.label}</Text>
                          </Pressable>
                        ))}
                      </View>
                    ))}
                  </View>
                  {!data.catalog.reviews && (
                    <Text style={s.footnote}>
                      Chưa có đánh giá để tính điểm trung bình.
                    </Text>
                  )}
                </View>
              </View>
              <View style={s.panel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showMonths }}
                  onPress={() => setShowMonths(!showMonths)}
                  style={({ pressed }) => [
                    s.monthToggle,
                    pressed && { opacity: 0.65 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={s.sectionTitle}>Xu hướng 6 tháng</Text>
                    <Text style={s.caption}>
                      Trong khoảng thời gian đã chọn
                    </Text>
                  </View>
                  <Ionicons
                    name={showMonths ? "chevron-up" : "chevron-down"}
                    size={21}
                    color={C.teal}
                  />
                </Pressable>
                {showMonths && (
                  <View style={s.monthContent}>
                    <MobileRevenueChart months={data.monthly} />
                    <Text style={s.caption}>
                      Số tiền phân theo ngày tạo đơn. Hệ thống chưa lưu ngày thu
                      tiền.
                    </Text>
                  </View>
                )}
              </View>
              <View style={s.definition}>
                <Ionicons
                  name="information-circle-outline"
                  size={19}
                  color={C.muted}
                />
                <Text style={[s.caption, { flex: 1 }]}>
                  Báo cáo và dashboard dùng chung công thức. Tiền đã thanh toán
                  chỉ tính đơn có trạng thái thanh toán “paid” và chưa hủy. Các
                  chỉ số này chưa thay thế báo cáo kế toán.
                </Text>
              </View>
              <Text style={s.updated}>
                Cập nhật{" "}
                {new Date(data.updatedAt).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "2-digit",
                })}{" "}
                · Kéo xuống để làm mới
              </Text>
            </>
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F4F7F7" },
  header: {
    minHeight: 68,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: C.ink,
    letterSpacing: -0.4,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    width: "100%",
    maxWidth: 1120,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 28,
    gap: 22,
  },
  filter: { gap: 10 },
  periods: {
    flexDirection: "row",
    backgroundColor: "#E6EDEC",
    padding: 4,
    gap: 4,
    borderRadius: 13,
  },
  period: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  activePeriod: { backgroundColor: C.white },
  periodText: { fontSize: 14, fontWeight: "600", color: C.muted },
  caption: { fontSize: 12, lineHeight: 19, color: C.muted },
  body: { fontSize: 14, lineHeight: 21, color: C.ink },
  row: { flexDirection: "row", gap: 8, alignItems: "center" },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  financialRow: { gap: 14 },
  moneyCard: {
    backgroundColor: "#09685E",
    padding: 20,
    borderRadius: 22,
    gap: 10,
  },
  moneyLabel: { color: "#DAF0E8", fontSize: 14 },
  moneyValue: {
    color: C.white,
    fontSize: 31,
    fontWeight: "700",
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  moneyNote: { color: "#D0EBE1", fontSize: 12, lineHeight: 19 },
  booked: {
    color: C.white,
    fontSize: 16,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  divider: { height: 1, backgroundColor: "#3B8B7F", marginVertical: 4 },
  summary: {
    backgroundColor: C.white,
    borderRadius: 18,
    flexDirection: "row",
    paddingVertical: 18,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 8,
  },
  summaryDivider: { width: 1, backgroundColor: C.line },
  summaryNumber: {
    fontSize: 28,
    fontWeight: "700",
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  columns: { gap: 24 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: C.ink,
    letterSpacing: -0.3,
  },
  sectionCaption: {
    fontSize: 12,
    lineHeight: 19,
    color: C.muted,
    marginTop: 6,
    marginBottom: 12,
  },
  panel: { backgroundColor: C.white, borderRadius: 18, overflow: "hidden" },
  statusItem: { padding: 16, gap: 10, minHeight: 72 },
  borderTop: { borderTopWidth: 1, borderColor: C.line },
  dot: { width: 9, height: 9, borderRadius: 4 },
  statusNumber: {
    fontSize: 19,
    fontWeight: "700",
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  percent: { width: 35, textAlign: "right", color: C.muted, fontSize: 12 },
  progressTrack: {
    height: 4,
    borderRadius: 3,
    backgroundColor: "#F0F4F3",
    overflow: "hidden",
  },
  footnote: { color: C.muted, fontSize: 11, lineHeight: 18, marginTop: 8 },
  catalogGrid: { gap: 12 },
  gridRow: { flexDirection: "row", gap: 12 },
  catalogCard: {
    flex: 1,
    minWidth: 0,
    padding: 16,
    borderRadius: 16,
    backgroundColor: C.white,
    gap: 8,
  },
  catalogValue: {
    fontSize: 27,
    fontWeight: "700",
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  monthToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 18,
    minHeight: 76,
  },
  monthContent: { padding: 18, paddingTop: 0 },
  definition: { flexDirection: "row", gap: 8 },
  updated: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center",
  },
  empty: { padding: 18, gap: 6, backgroundColor: C.white, borderRadius: 16 },
  error: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
    backgroundColor: "#FFF0ED",
    borderRadius: 16,
  },
  errorText: { fontSize: 14, lineHeight: 21, color: C.danger },
  retry: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  link: { fontSize: 14, color: C.teal, fontWeight: "600" },
  skeleton: { borderRadius: 18, backgroundColor: "#E2EAE7" },
});
