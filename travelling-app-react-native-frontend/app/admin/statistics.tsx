import React, { useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { DashboardPeriod } from "../../services/dashboardService";
import {
  AdminPage,
  AdminLoading,
  adminColors as C,
  adminShadow,
} from "../../components/admin/AdminMobileUi";
import { useAdminDashboard } from "../../components/admin/useAdminDashboard";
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
  const [period, setPeriod] = useState<DashboardPeriod>("30");
  const [details, setDetails] = useState(false);
  const [months, setMonths] = useState(false);
  const { data, loading, refreshing, error, load } = useAdminDashboard(period);
  const label =
    period === "all" ? "Toàn bộ thời gian" : period + " ngày gần đây";
  const catalog: {
    title: string;
    value: number | string;
    icon: Icon;
    path: string;
  }[] = data
    ? [
        {
          title: "Tài khoản",
          value: data.catalog.users,
          icon: "people-outline",
          path: "/admin/users",
        },
        {
          title: "Tour du lịch",
          value: data.catalog.tours,
          icon: "map-outline",
          path: "/all-tours",
        },
        {
          title: "Khách sạn",
          value: data.catalog.hotels,
          icon: "bed-outline",
          path: "/admin/hotels",
        },
        {
          title: "Dịch vụ",
          value: data.catalog.services,
          icon: "briefcase-outline",
          path: "/admin/services",
        },
        {
          title: "Đánh giá",
          value: data.catalog.reviews,
          icon: "chatbubble-outline",
          path: "/admin/reviews",
        },
        {
          title: "Điểm TB /5",
          value: data.catalog.reviews
            ? data.catalog.rating.toLocaleString("vi-VN", {
                maximumFractionDigits: 1,
              })
            : "—",
          icon: "star-outline",
          path: "/admin/reviews",
        },
      ]
    : [];
  return (
    <AdminPage
      title="Báo cáo"
      subtitle="Theo dõi hoạt động du lịch"
      refreshing={refreshing}
      onRefresh={() => load(true)}
    >
      <View style={s.content}>
        <View style={s.periods}>
          {(["30", "90", "all"] as DashboardPeriod[]).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: period === value }}
              onPress={() => setPeriod(value)}
              style={({ pressed }) => [
                s.period,
                period === value && s.activePeriod,
                pressed && s.pressed,
              ]}
            >
              <Text style={[s.periodText, period === value && s.white]}>
                {value === "all" ? "Tất cả" : value + " ngày"}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.caption}>{label} · Theo ngày tạo đơn</Text>
        {!!error && (
          <View accessibilityRole="alert" style={s.error}>
            <Text style={s.body}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => load()}
              style={s.toggle}
            >
              <Text style={s.link}>Thử lại</Text>
            </Pressable>
          </View>
        )}
        {loading ? (
          <AdminLoading label="Đang tổng hợp báo cáo…" />
        ) : (
          data && (
            <>
              <View
                style={[s.financialRow, landscape && { flexDirection: "row" }]}
              >
                <View style={[s.moneyCard, landscape && { flex: 1.5 }]}>
                  <View pointerEvents="none" accessible={false} style={s.art}>
                    <Image
                      source={require("../../assets/admin/emerald-balloon.png")}
                      resizeMode="cover"
                      style={[
                        StyleSheet.absoluteFillObject,
                        { width: "100%", height: "100%" },
                      ]}
                    />
                    <LinearGradient
                      colors={["#006B5D", "rgba(0,107,93,0.3)"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFillObject}
                    />
                  </View>
                  <View style={s.row}>
                    <Ionicons name="wallet-outline" size={17} color="#E1FFF0" />
                    <Text style={s.moneyLabel}>Tiền đã thanh toán</Text>
                  </View>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={s.moneyValue}
                  >
                    {money(data.summary.paid)}
                  </Text>
                  <View style={s.moneyFooter}>
                    <Text style={s.moneyNote}>Giá trị đặt tour</Text>
                    <Text style={s.booked}>{money(data.summary.booked)}</Text>
                  </View>
                </View>
                <View style={[s.summary, landscape && { flex: 1 }]}>
                  <View style={s.metric}>
                    <Ionicons
                      name="receipt-outline"
                      size={18}
                      color={C.primary}
                    />
                    <Text style={s.metricValue}>{data.summary.bookings}</Text>
                    <Text style={s.body}>đơn</Text>
                  </View>
                  <View style={s.separator} />
                  <View style={s.metric}>
                    <Ionicons
                      name="people-outline"
                      size={18}
                      color={C.primary}
                    />
                    <Text style={s.metricValue}>{data.summary.travelers}</Text>
                    <Text style={s.body}>lượt khách</Text>
                  </View>
                </View>
              </View>
              <View>
                <Text accessibilityRole="header" style={s.sectionTitle}>
                  Trạng thái đặt tour
                </Text>
                <View style={s.statusGrid}>
                  {data.statuses.map((item) => (
                    <Pressable
                      key={item.status}
                      accessibilityRole="button"
                      accessibilityLabel={
                        statusLabels[item.status] +
                        ": " +
                        item.count +
                        " đơn. Xem danh sách toàn hệ thống"
                      }
                      onPress={() =>
                        router.push({
                          pathname: "/admin/bookings",
                          params: { status: item.status },
                        })
                      }
                      style={({ pressed }) => [
                        s.statusCard,
                        landscape && { width: "24%" },
                        pressed && s.pressed,
                      ]}
                    >
                      <View style={s.statusTop}>
                        <View
                          style={[
                            s.dot,
                            { backgroundColor: statusColors[item.status].bar },
                          ]}
                        />
                        <Text style={s.statusLabel}>
                          {statusLabels[item.status]}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={12}
                          color={C.muted}
                        />
                      </View>
                      <View style={s.between}>
                        <Text style={s.statusValue}>
                          {item.count} <Text style={s.caption}>đơn</Text>
                        </Text>
                        <Text style={s.caption}>
                          {data.summary.bookings
                            ? Math.round(
                                (item.count / data.summary.bookings) * 100,
                              )
                            : 0}
                          %
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
                {!data.summary.bookings && (
                  <Text style={s.note}>
                    Chưa có đơn trong khoảng thời gian này. Hãy chọn khoảng
                    khác.
                  </Text>
                )}
                <Text style={s.note}>
                  Chạm trạng thái để xem đơn toàn hệ thống.
                </Text>
              </View>
              <View>
                <Text accessibilityRole="header" style={s.sectionTitle}>
                  Danh mục hệ thống
                </Text>
                <Text style={s.note}>
                  Tổng số hiện tại · không phụ thuộc bộ lọc
                </Text>
                <View style={s.catalogGrid}>
                  {[0, 2, 4].map((start) => (
                    <View key={start} style={s.catalogRow}>
                      {catalog.slice(start, start + 2).map((item) => (
                        <Pressable
                          key={item.title}
                          accessibilityRole="button"
                          accessibilityLabel={item.title + ": " + item.value}
                          onPress={() => router.push(item.path as never)}
                          style={({ pressed }) => [
                            s.catalog,
                            pressed && s.pressed,
                          ]}
                        >
                          <Ionicons
                            name={item.icon}
                            size={18}
                            color={C.primary}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={s.catalogLabel}>{item.title}</Text>
                            <Text style={s.catalogValue}>{item.value}</Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  ))}
                </View>
              </View>
              <View style={s.panel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: months }}
                  onPress={() => setMonths(!months)}
                  style={({ pressed }) => [s.toggle, pressed && s.pressed]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={s.bodyStrong}>Xu hướng tiền đặt tour</Text>
                    <Text style={s.caption}>
                      6 tháng gần nhất · trong bộ lọc đã chọn
                    </Text>
                  </View>
                  <Ionicons
                    name={months ? "chevron-up" : "chevron-down"}
                    size={18}
                    color={C.primary}
                  />
                </Pressable>
                {months && (
                  <View style={s.expanded}>
                    <MobileRevenueChart months={data.monthly} />
                    <Text style={s.note}>
                      Phân theo ngày tạo đơn; chưa phải ngày thu tiền.
                    </Text>
                  </View>
                )}
              </View>
              <View style={s.panel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: details }}
                  onPress={() => setDetails(!details)}
                  style={({ pressed }) => [s.toggle, pressed && s.pressed]}
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={19}
                    color={C.primary}
                  />
                  <Text style={[s.bodyStrong, { flex: 1 }]}>
                    Cách tính số liệu
                  </Text>
                  <Ionicons
                    name={details ? "chevron-up" : "chevron-down"}
                    size={18}
                    color={C.primary}
                  />
                </Pressable>
                {details && (
                  <View style={s.expanded}>
                    <Text style={s.note}>
                      Tiền đã thanh toán: đơn paid và chưa hủy. Giá trị đặt
                      tour: mọi đơn chưa hủy, gồm cả đơn chưa thanh toán. Lượt
                      khách không gồm đơn hủy. Số đơn và phân bổ trạng thái gồm
                      cả đơn hủy. Các số liệu này chưa thay thế báo cáo kế toán.
                    </Text>
                  </View>
                )}
              </View>
              <Text style={s.updated}>
                Cập nhật{" "}
                {new Date(data.updatedAt).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "2-digit",
                })}
              </Text>
            </>
          )
        )}
      </View>
    </AdminPage>
  );
}
const s = StyleSheet.create({
  financialRow: { gap: 12, minWidth: 0 },
  content: { paddingHorizontal: 16, paddingTop: 4, gap: 12 },
  periods: {
    flexDirection: "row",
    borderRadius: 26,
    padding: 3,
    backgroundColor: "rgba(255,255,255,0.8)",
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  period: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  activePeriod: { backgroundColor: C.primary },
  periodText: { fontSize: 13, fontWeight: "600", color: C.muted },
  white: { color: "white" },
  pressed: { opacity: 0.65 },
  caption: { fontSize: 11, lineHeight: 16, color: C.muted },
  body: { fontSize: 13, lineHeight: 19, color: C.ink },
  bodyStrong: { fontSize: 14, fontWeight: "600", color: C.ink },
  link: { fontSize: 13, fontWeight: "600", color: C.primary },
  row: { flexDirection: "row", gap: 7, alignItems: "center" },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  moneyCard: {
    backgroundColor: "#006B5D",
    borderRadius: 20,
    padding: 14,
    gap: 7,
    ...adminShadow,
    overflow: "hidden",
  },
  art: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "45%",
    opacity: 0.75,
  },
  moneyLabel: { fontSize: 12, color: "#E1FFF0" },
  moneyValue: {
    fontSize: 27,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  moneyFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    paddingTop: 8,
  },
  moneyNote: { fontSize: 11, color: "#E1FFF0" },
  booked: {
    fontSize: 14,
    fontWeight: "700",
    color: "white",
    fontVariant: ["tabular-nums"],
  },
  summary: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 16,
    paddingVertical: 12,
    ...adminShadow,
  },
  metric: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  metricValue: {
    fontSize: 19,
    fontWeight: "700",
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  separator: { width: 1, backgroundColor: C.line },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: C.ink,
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  statusGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 8,
  },
  statusCard: {
    width: "48.5%",
    borderRadius: 16,
    padding: 12,
    gap: 6,
    backgroundColor: "white",
    ...adminShadow,
  },
  statusTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  statusLabel: { flex: 1, fontSize: 12, color: C.muted },
  statusValue: {
    fontSize: 21,
    fontWeight: "700",
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  note: { fontSize: 11, lineHeight: 17, color: C.muted, marginTop: 6 },
  catalogGrid: { gap: 8, marginTop: 10 },
  catalogRow: { flexDirection: "row", gap: 8 },
  catalog: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 16,
    padding: 12,
    gap: 10,
    ...adminShadow,
  },
  catalogValue: { fontSize: 18, fontWeight: "700", color: C.ink },
  catalogLabel: { fontSize: 11, color: C.muted },
  panel: { backgroundColor: "white", borderRadius: 18, ...adminShadow },
  toggle: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
  },
  expanded: { padding: 12, paddingTop: 0 },
  updated: {
    fontSize: 10,
    textAlign: "center",
    color: C.muted,
    lineHeight: 16,
  },
  error: { padding: 12, borderRadius: 16, backgroundColor: "#FFF0ED" },
});
