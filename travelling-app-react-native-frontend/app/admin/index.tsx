import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { getCurrentUser, logout } from "../../services/authService";
import {
  DashboardData,
  DashboardPeriod,
  getDashboard,
} from "../../services/dashboardService";
import {
  colors as C,
  styles as s,
} from "../../components/admin/dashboardStyles";
import {
  RevenueChart,
  StatusChart,
  statusLabels,
  statusColors,
  money,
  compactMoney,
  formatDate,
} from "../../components/admin/DashboardCharts";
import MobileAdminDashboard from "../../components/admin/MobileAdminDashboard";
import UserAvatar from "../../components/UserAvatar";

type IconName = keyof typeof Ionicons.glyphMap;
const menu: { label: string; icon: IconName; route: string; group?: string }[] =
  [
    {
      label: "Tổng quan",
      icon: "grid-outline",
      route: "/admin",
      group: "Điều hành",
    },
    {
      label: "Đơn đặt tour",
      icon: "receipt-outline",
      route: "/admin/bookings",
    },
    {
      label: "Duyệt đặt tour",
      icon: "checkmark-circle-outline",
      route: "/admin/tours",
    },
    {
      label: "Khách hàng",
      icon: "people-outline",
      route: "/admin/users",
      group: "Quản lý",
    },
    { label: "Khách sạn", icon: "bed-outline", route: "/admin/hotels" },
    { label: "Dịch vụ", icon: "briefcase-outline", route: "/admin/services" },
    { label: "Đánh giá", icon: "star-outline", route: "/admin/reviews" },
    {
      label: "Báo cáo thống kê",
      icon: "bar-chart-outline",
      route: "/admin/statistics",
      group: "Báo cáo",
    },
    {
      label: "Phân tích",
      icon: "pie-chart-outline",
      route: "/admin/analytics",
    },
  ];
function Action({
  label,
  icon,
  onPress,
  primary = false,
  disabled = false,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={onPress}
      style={({ pressed }) => [
        s.action,
        primary && s.primaryAction,
        hover && { backgroundColor: primary ? "#087B71" : C.canvas },
        { opacity: disabled ? 0.5 : pressed ? 0.7 : 1 },
      ]}
    >
      {icon && (
        <Ionicons name={icon} size={17} color={primary ? C.white : C.ink} />
      )}
      <Text style={[s.actionText, primary && { color: C.white }]}>{label}</Text>
    </Pressable>
  );
}
export default function AdminDashboardScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const mobileLayout =
    Platform.OS !== "web" || width < 1000 || Math.min(width, height) < 600;
  const desktop = width >= 1100,
    phone = width < 700;
  const [user, setUser] = useState<{
    name: string;
    role: string;
    avatarUrl?: string;
  } | null>(null);
  const [period, setPeriod] = useState<DashboardPeriod>("30");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true),
    [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(""),
    [drawer, setDrawer] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false),
    [loggingOut, setLoggingOut] = useState(false);
  const [search, setSearch] = useState("");
  const request = useRef<AbortController | null>(null);
  const navigate = (path: string) => {
    setDrawer(false);
    router.push(path as never);
  };
  const load = useCallback(
    async (refresh = false) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setError("");
      setLoading(!refresh);
      if (!refresh) setData(null);
      setRefreshing(refresh);
      try {
        const current = await getCurrentUser();
        if (controller.signal.aborted) return;
        if (!current) {
          router.replace("/login");
          return;
        }
        if (current.role !== "admin") {
          router.replace("/(tabs)");
          return;
        }
        setUser(current);
        const result = await getDashboard(period, controller.signal);
        if (!controller.signal.aborted) setData(result);
      } catch (cause) {
        if (!axios.isCancel(cause) && !controller.signal.aborted)
          setError(
            "Không thể tải tổng quan. Vui lòng kiểm tra kết nối và thử lại.",
          );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [period, router],
  );
  useFocusEffect(
    useCallback(() => {
      load();
      return () => request.current?.abort();
    }, [load]),
  );
  useEffect(() => {
    if (desktop) setDrawer(false);
  }, [desktop]);

  if (mobileLayout) {
    return (
      <MobileAdminDashboard
        user={user}
        data={data}
        period={period}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onPeriodChange={setPeriod}
        onRefresh={() => load(true)}
        onRetry={() => load()}
      />
    );
  }

  const sidebar = (
    <View style={s.sidebar}>
      <View style={s.brand}>
        <View style={s.brandIcon}>
          <Ionicons name="compass-outline" size={25} color={C.white} />
        </View>
        <View>
          <Text style={s.brandName}>
            travel<Text style={{ color: "#64D6BC" }}>.</Text>
          </Text>
          <Text style={s.brandCaption}>KHÔNG GIAN QUẢN TRỊ</Text>
        </View>
        {!desktop && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng menu"
            onPress={() => setDrawer(false)}
            style={s.drawerClose}
          >
            <Ionicons name="close" size={22} color={C.white} />
          </Pressable>
        )}
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.navList}
      >
        {menu.map((item) => (
          <React.Fragment key={item.route}>
            {item.group && <Text style={s.navGroup}>{item.group}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: item.route === "/admin" }}
              onPress={() => navigate(item.route)}
              style={({ pressed }) => [
                s.navItem,
                item.route === "/admin" && s.navActive,
                pressed && { backgroundColor: "#254054" },
              ]}
            >
              <Ionicons
                name={item.icon}
                size={19}
                color={item.route === "/admin" ? "#80E1C9" : "#A5B6C6"}
              />
              <Text
                style={[
                  s.navText,
                  item.route === "/admin" && { color: C.white },
                ]}
              >
                {item.label}
              </Text>
              {item.route === "/admin/bookings" && !!data?.pendingAllTime && (
                <Text style={s.navBadge}>{data.pendingAllTime}</Text>
              )}
            </Pressable>
          </React.Fragment>
        ))}
      </ScrollView>
      <View style={s.sidebarFoot}>
        <View style={s.workspace}>
          <Ionicons name="business-outline" size={19} color="#A5B6C6" />
          <View>
            <Text style={s.workspaceName}>Travel Mobile</Text>
            <Text style={s.workspaceCaption}>Quản trị hệ thống du lịch</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setDrawer(false);
            setConfirmLogout(true);
          }}
          style={({ pressed }) => [s.navItem, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="log-out-outline" size={20} color="#A5B6C6" />
          <Text style={s.navText}>Đăng xuất</Text>
        </Pressable>
      </View>
    </View>
  );
  const selectedLabel =
    period === "all" ? "Toàn bộ thời gian" : `${period} ngày gần đây`;
  const recent =
    data?.recent.filter((b) =>
      `${b.id} ${b.customer} ${b.tour}`
        .toLocaleLowerCase("vi")
        .includes(search.toLocaleLowerCase("vi")),
    ) || [];
  const openBooking = (id: string) =>
    router.push({ pathname: "/admin/bookings", params: { bookingId: id } });
  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <View style={s.root}>
        {desktop && sidebar}
        <View style={s.main}>
          <View style={[s.topbar, phone && { paddingHorizontal: 20 }]}>
            <View style={s.row}>
              {!desktop && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mở menu quản trị"
                  onPress={() => setDrawer(true)}
                  style={s.iconButton}
                >
                  <Ionicons name="menu-outline" size={24} color={C.ink} />
                </Pressable>
              )}
              <Text style={s.breadcrumb}>
                {phone ? "Travel Admin" : "Không gian quản trị"}
              </Text>
              {!phone && (
                <>
                  <Ionicons name="chevron-forward" size={13} color={C.muted} />
                  <Text style={s.breadcrumbCurrent}>Tổng quan</Text>
                </>
              )}
            </View>
            <View style={s.row}>
              {!phone && (
                <Action
                  label="Xem website"
                  icon="open-outline"
                  onPress={() => router.push("/(tabs)")}
                />
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thông báo"
                onPress={() => router.push("/notifications")}
                style={s.iconButton}
              >
                <Ionicons
                  name="notifications-outline"
                  size={21}
                  color={C.ink}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hồ sơ quản trị viên"
                onPress={() => router.push("/profile")}
                style={s.avatar}
              >
                <UserAvatar name={user?.name} uri={user?.avatarUrl} size={40} />
              </Pressable>
            </View>
          </View>
          <ScrollView
            style={s.scroll}
            contentContainerStyle={[s.content, phone && s.phoneContent]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => load(true)}
                tintColor={C.teal}
              />
            }
          >
            <View style={[s.pageHeading, phone && s.stack]}>
              <View style={{ flex: 1 }}>
                <Text style={s.eyebrow}>TRAVEL OPERATIONS</Text>
                <Text
                  accessibilityRole="header"
                  style={[s.title, phone && { fontSize: 28 }]}
                >
                  Tổng quan kinh doanh
                </Text>
                <Text style={s.subtitle}>
                  Chào {user?.name || "quản trị viên"}, cùng theo dõi hoạt động
                  du lịch hôm nay.
                </Text>
              </View>
              <Action
                label="Xem báo cáo"
                icon="arrow-forward-outline"
                onPress={() => navigate("/admin/statistics")}
              />
            </View>
            <View style={[s.filterbar, phone && s.stack]}>
              <View style={s.periods}>
                {(["30", "90", "all"] as DashboardPeriod[]).map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: value === period }}
                    onPress={() => setPeriod(value)}
                    style={({ pressed }) => [
                      s.period,
                      value === period && s.periodActive,
                      pressed && { opacity: 0.65 },
                    ]}
                  >
                    <Text
                      style={[
                        s.periodText,
                        value === period && { color: C.ink },
                      ]}
                    >
                      {value === "all" ? "Tất cả" : `${value} ngày`}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={s.row}>
                <Ionicons name="calendar-outline" size={16} color={C.muted} />
                <Text style={s.smallText}>{selectedLabel}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Làm mới dữ liệu"
                  disabled={loading || refreshing}
                  onPress={() => load(true)}
                  style={s.iconButton}
                >
                  {refreshing ? (
                    <ActivityIndicator color={C.teal} size="small" />
                  ) : (
                    <Ionicons
                      name="refresh-outline"
                      size={18}
                      color={C.muted}
                    />
                  )}
                </Pressable>
              </View>
            </View>
            {!!error && (
              <View accessibilityRole="alert" style={s.error}>
                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={C.danger}
                />
                <Text style={[s.body, { flex: 1, color: C.danger }]}>
                  {error}
                </Text>
                <Action label="Thử lại" onPress={() => load()} />
              </View>
            )}
            {loading ? (
              <View
                accessibilityLabel="Đang tải dữ liệu tổng quan"
                style={s.skeletonBlock}
              >
                <View style={s.metrics}>
                  {[0, 1, 2, 3].map((item) => (
                    <View
                      key={item}
                      style={[
                        s.skeletonCard,
                        { width: phone ? "48%" : "23.5%" },
                      ]}
                    >
                      <View style={s.skeletonLine} />
                      <View
                        style={[s.skeletonLine, { width: "75%", height: 28 }]}
                      />
                    </View>
                  ))}
                </View>
                <View style={s.skeletonChart} />
                <Text style={s.smallText}>Đang tổng hợp dữ liệu…</Text>
              </View>
            ) : (
              data && (
                <>
                  <View style={s.metrics}>
                    {[
                      {
                        label: "Tiền đã thanh toán",
                        value:
                          width < 1250
                            ? compactMoney(data.summary.paid)
                            : money(data.summary.paid),
                        detail: "Đã trả tiền, không gồm đơn hủy",
                        icon: "wallet-outline" as IconName,
                        primary: true,
                      },
                      {
                        label: "Tổng đơn đặt tour",
                        value: data.summary.bookings.toLocaleString("vi-VN"),
                        detail: `${
                          data.statuses.find((i) => i.status === "confirmed")
                            ?.count || 0
                        } đơn đã xác nhận`,
                        icon: "receipt-outline" as IconName,
                      },
                      {
                        label: "Lượt khách du lịch",
                        value: data.summary.travelers.toLocaleString("vi-VN"),
                        detail: "Tổng số khách từ đơn chưa hủy",
                        icon: "people-outline" as IconName,
                      },
                      {
                        label: "Giá trị đặt tour",
                        value:
                          width < 1250
                            ? compactMoney(data.summary.booked)
                            : money(data.summary.booked),
                        detail: "Bao gồm đơn chưa thanh toán",
                        icon: "trending-up-outline" as IconName,
                      },
                    ].map((metric) => (
                      <View
                        key={metric.label}
                        style={[
                          s.metric,
                          { width: phone ? "48%" : "23.5%" },
                          metric.primary && s.metricPrimary,
                        ]}
                      >
                        <View style={s.metricTop}>
                          <Text
                            style={[s.metricLabel, metric.primary && s.onTeal]}
                          >
                            {metric.label}
                          </Text>
                          <Ionicons
                            name={metric.icon}
                            size={19}
                            color={metric.primary ? "#C4EAE3" : C.muted}
                          />
                        </View>
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          style={[
                            s.metricValue,
                            phone && { fontSize: 23 },
                            metric.primary && { color: C.white },
                          ]}
                        >
                          {metric.value}
                        </Text>
                        <Text
                          style={[s.metricDetail, metric.primary && s.onTeal]}
                        >
                          {metric.detail}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({
                        pathname: "/admin/bookings",
                        params: { status: "pending" },
                      })
                    }
                    style={({ pressed }) => [
                      s.attention,
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <View style={s.attentionIcon}>
                      <Ionicons name="time-outline" size={21} color={C.amber} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.attentionTitle}>
                        {data.pendingAllTime
                          ? `${data.pendingAllTime} đơn đặt tour đang chờ xác nhận`
                          : "Không có đơn đặt tour chờ xử lý"}
                      </Text>
                      <Text style={s.smallText}>
                        Hàng đợi xử lý trên toàn hệ thống
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={20} color={C.amber} />
                  </Pressable>
                  <View style={[s.analyticsRow, width < 1000 && s.stack]}>
                    <View style={[s.panel, { flex: 1.8 }]}>
                      <View style={s.panelHeading}>
                        <View>
                          <Text
                            accessibilityRole="header"
                            style={s.sectionTitle}
                          >
                            Xu hướng đặt tour
                          </Text>
                          <Text style={s.smallText}>
                            6 tháng gần nhất · trong khoảng thời gian đã chọn
                          </Text>
                        </View>
                        <Ionicons
                          name="bar-chart-outline"
                          size={20}
                          color={C.muted}
                        />
                      </View>
                      <View style={s.chartHeadline}>
                        <Text style={s.chartAmount}>
                          {money(data.summary.paid)}
                        </Text>
                        <Text style={s.smallText}>
                          đã thanh toán{" "}
                          {period === "all"
                            ? "trong toàn bộ thời gian"
                            : `trong ${period} ngày`}
                        </Text>
                      </View>
                      <RevenueChart months={data.monthly} />
                      <Text style={s.chartNote}>
                        Số tiền theo ngày tạo đơn; hệ thống chưa lưu ngày thu
                        tiền.
                      </Text>
                    </View>
                    <View style={[s.panel, { flex: 1 }]}>
                      <Text accessibilityRole="header" style={s.sectionTitle}>
                        Trạng thái đặt tour
                      </Text>
                      <Text style={s.smallText}>{selectedLabel}</Text>
                      <StatusChart
                        statuses={data.statuses}
                        total={data.summary.bookings}
                      />
                    </View>
                  </View>
                  <View style={s.panel}>
                    <View style={[s.panelHeading, phone && s.stack]}>
                      <View>
                        <Text accessibilityRole="header" style={s.sectionTitle}>
                          Đơn đặt tour gần đây
                        </Text>
                        <Text style={s.smallText}>
                          5 đơn mới nhất trong khoảng thời gian đã chọn
                        </Text>
                      </View>
                      <Action
                        label="Tất cả đơn"
                        icon="arrow-forward-outline"
                        onPress={() => navigate("/admin/bookings")}
                      />
                    </View>
                    <View style={s.searchBox}>
                      <Ionicons
                        name="search-outline"
                        size={18}
                        color={C.muted}
                      />
                      <TextInput
                        accessibilityLabel="Tìm trong 5 đơn mới nhất"
                        placeholder="Tìm mã đơn, khách hàng hoặc tour…"
                        value={search}
                        onChangeText={setSearch}
                        style={s.searchInput}
                        placeholderTextColor={C.muted}
                      />
                    </View>
                    {!phone && (
                      <View style={s.tableHead}>
                        <Text style={[s.tableLabel, { flex: 1.15 }]}>
                          KHÁCH HÀNG
                        </Text>
                        <Text style={[s.tableLabel, { flex: 1.7 }]}>
                          TOUR / KHỞI HÀNH
                        </Text>
                        <Text style={[s.tableLabel, { flex: 1 }]}>
                          TỔNG TIỀN
                        </Text>
                        <Text style={[s.tableLabel, { flex: 1 }]}>
                          TRẠNG THÁI
                        </Text>
                        <View style={{ width: 24 }} />
                      </View>
                    )}
                    {recent.length ? (
                      recent.map((b) => (
                        <Pressable
                          key={b.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Xem đơn của ${b.customer}, ${b.tour}`}
                          onPress={() => openBooking(b.id)}
                          style={({ pressed }) => [
                            s.tableRow,
                            phone && s.mobileBooking,
                            pressed && { backgroundColor: C.canvas },
                          ]}
                        >
                          <View
                            style={[s.customerCell, !phone && { flex: 1.15 }]}
                          >
                            <View style={s.customerAvatar}>
                              <Text style={s.customerInitial}>
                                {b.customer.charAt(0)}
                              </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text numberOfLines={1} style={s.cellStrong}>
                                {b.customer}
                              </Text>
                              <Text style={s.smallText}>
                                #{b.id.slice(-6).toUpperCase()}
                              </Text>
                            </View>
                          </View>
                          <View style={!phone && { flex: 1.7 }}>
                            <Text
                              numberOfLines={phone ? 2 : 1}
                              style={s.cellStrong}
                            >
                              {b.tour}
                            </Text>
                            <Text style={s.smallText}>
                              {formatDate(b.startDate)} · {b.numberOfPeople}{" "}
                              khách
                            </Text>
                          </View>
                          <View style={!phone && { flex: 1 }}>
                            <Text style={s.cellStrong}>
                              {money(b.totalPrice)}
                            </Text>
                            <Text style={s.smallText}>
                              {b.paymentStatus === "paid"
                                ? "Đã thanh toán"
                                : b.paymentStatus === "refunded"
                                  ? "Đã hoàn tiền"
                                  : "Chưa thanh toán"}
                            </Text>
                          </View>
                          <View style={!phone && { flex: 1 }}>
                            <View
                              style={[
                                s.statusBadge,
                                {
                                  backgroundColor:
                                    statusColors[b.status].background,
                                },
                              ]}
                            >
                              <Text
                                style={{
                                  color: statusColors[b.status].text,
                                  fontSize: 12,
                                  fontWeight: "600",
                                }}
                              >
                                {statusLabels[b.status]}
                              </Text>
                            </View>
                          </View>
                          {!phone && (
                            <Ionicons
                              name="chevron-forward"
                              size={17}
                              color={C.muted}
                              style={{ width: 24 }}
                            />
                          )}
                        </Pressable>
                      ))
                    ) : (
                      <View style={s.empty}>
                        <Ionicons
                          name="file-tray-outline"
                          size={30}
                          color={C.muted}
                        />
                        <Text style={s.body}>
                          {search
                            ? "Không có đơn khớp nội dung tìm kiếm."
                            : "Chưa có đơn đặt tour trong thời gian này."}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={[s.analyticsRow, width < 1000 && s.stack]}>
                    <View style={[s.panel, { flex: 1.5 }]}>
                      <View style={s.panelHeading}>
                        <View>
                          <Text
                            accessibilityRole="header"
                            style={s.sectionTitle}
                          >
                            Tour được đặt nhiều
                          </Text>
                          <Text style={s.smallText}>
                            Xếp hạng theo số đơn, không gồm đơn hủy
                          </Text>
                        </View>
                        <Ionicons
                          name="compass-outline"
                          size={21}
                          color={C.muted}
                        />
                      </View>
                      {data.popular.map((tour, index) => (
                        <Pressable
                          key={tour.id}
                          accessibilityRole="button"
                          onPress={() =>
                            router.push({
                              pathname: "/tour-detail",
                              params: { id: tour.id },
                            })
                          }
                          style={({ pressed }) => [
                            s.popularRow,
                            pressed && { opacity: 0.7 },
                          ]}
                        >
                          <Text style={s.rank}>0{index + 1}</Text>
                          {tour.image ? (
                            <Image
                              source={{ uri: tour.image }}
                              accessibilityLabel={tour.destination}
                              style={s.tourImage}
                            />
                          ) : (
                            <View style={[s.tourImage, s.imagePlaceholder]}>
                              <Ionicons
                                name="image-outline"
                                size={22}
                                color={C.muted}
                              />
                            </View>
                          )}
                          <View style={{ flex: 1 }}>
                            <Text style={s.cellStrong} numberOfLines={2}>
                              {tour.name}
                            </Text>
                            <Text style={s.smallText}>{tour.destination}</Text>
                          </View>
                          <View>
                            <Text style={s.popularCount}>
                              {tour.bookings} đơn
                            </Text>
                            <Text style={s.smallText}>
                              {tour.travelers} khách
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                      {!data.popular.length && (
                        <Text style={s.emptyText}>
                          Chưa có tour được đặt trong thời gian này.
                        </Text>
                      )}
                    </View>
                    <View style={[s.panel, { flex: 1 }]}>
                      <View style={s.panelHeading}>
                        <View>
                          <Text
                            accessibilityRole="header"
                            style={s.sectionTitle}
                          >
                            Sắp khởi hành
                          </Text>
                          <Text style={s.smallText}>
                            Đơn đã xác nhận · toàn hệ thống
                          </Text>
                        </View>
                        <Ionicons
                          name="airplane-outline"
                          size={21}
                          color={C.muted}
                        />
                      </View>
                      {data.upcoming.map((b) => (
                        <Pressable
                          key={b.id}
                          accessibilityRole="button"
                          onPress={() => openBooking(b.id)}
                          style={({ pressed }) => [
                            s.departure,
                            pressed && { opacity: 0.7 },
                          ]}
                        >
                          <View style={s.departureDate}>
                            <Text style={s.departureDay}>
                              {new Date(b.startDate).getDate()}
                            </Text>
                            <Text style={s.departureMonth}>
                              TH{new Date(b.startDate).getMonth() + 1}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text numberOfLines={2} style={s.cellStrong}>
                              {b.tour}
                            </Text>
                            <Text style={s.smallText}>
                              {b.numberOfPeople} khách ·{" "}
                              {formatDate(b.startDate)}
                            </Text>
                          </View>
                          <Ionicons
                            name="chevron-forward"
                            size={16}
                            color={C.muted}
                          />
                        </Pressable>
                      ))}
                      {!data.upcoming.length && (
                        <Text style={s.emptyText}>
                          Chưa có đơn đã xác nhận sắp khởi hành.
                        </Text>
                      )}
                      <Action
                        label="Quản lý đặt tour"
                        onPress={() => navigate("/admin/bookings")}
                      />
                    </View>
                  </View>
                  <View style={s.catalogStrip}>
                    {[
                      {
                        label: "Tour",
                        count: data.catalog.tours,
                        path: "/all-tours",
                        icon: "map-outline" as IconName,
                      },
                      {
                        label: "Khách sạn",
                        count: data.catalog.hotels,
                        path: "/admin/hotels",
                        icon: "bed-outline" as IconName,
                      },
                      {
                        label: "Dịch vụ",
                        count: data.catalog.services,
                        path: "/admin/services",
                        icon: "briefcase-outline" as IconName,
                      },
                      {
                        label: "Tài khoản",
                        count: data.catalog.users,
                        path: "/admin/users",
                        icon: "people-outline" as IconName,
                      },
                      {
                        label: "Đánh giá",
                        count: data.catalog.reviews,
                        path: "/admin/reviews",
                        icon: "star-outline" as IconName,
                      },
                    ].map((item) => (
                      <Pressable
                        key={item.label}
                        accessibilityRole="button"
                        onPress={() => navigate(item.path)}
                        style={({ pressed }) => [
                          s.catalogItem,
                          pressed && { opacity: 0.6 },
                        ]}
                      >
                        <Ionicons name={item.icon} size={19} color={C.teal} />
                        <Text style={s.cellStrong}>{item.count}</Text>
                        <Text style={s.smallText}>{item.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={[s.footer, phone && s.stack]}>
                    <Text style={s.smallText}>
                      Travel Mobile · Trang điều hành du lịch
                    </Text>
                    <Text style={s.smallText}>
                      Cập nhật{" "}
                      {new Date(data.updatedAt).toLocaleString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                      })}
                    </Text>
                  </View>
                </>
              )
            )}
          </ScrollView>
        </View>
      </View>
      <Modal
        visible={drawer && !desktop}
        transparent
        animationType="none"
        onRequestClose={() => setDrawer(false)}
      >
        <SafeAreaView style={s.drawerOverlay}>
          <Pressable
            accessibilityLabel="Đóng menu quản trị"
            style={s.backdrop}
            onPress={() => setDrawer(false)}
          />
          {sidebar}
        </SafeAreaView>
      </Modal>
      <Modal
        visible={confirmLogout}
        transparent
        animationType="none"
        onRequestClose={() => setConfirmLogout(false)}
      >
        <View style={s.confirmOverlay}>
          <View style={s.confirmCard}>
            <Ionicons name="log-out-outline" size={30} color={C.teal} />
            <Text style={s.sectionTitle}>Đăng xuất tài khoản?</Text>
            <Text style={s.body}>
              Bạn có thể đăng nhập lại để tiếp tục quản lý hệ thống.
            </Text>
            <View style={s.row}>
              <Action
                label="Ở lại"
                disabled={loggingOut}
                onPress={() => setConfirmLogout(false)}
              />
              <Action
                label={loggingOut ? "Đang đăng xuất…" : "Đăng xuất"}
                disabled={loggingOut}
                primary
                onPress={async () => {
                  setLoggingOut(true);
                  try {
                    await logout();
                    router.replace("/login");
                  } finally {
                    setLoggingOut(false);
                    setConfirmLogout(false);
                  }
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
