import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import {
  DashboardData,
  DashboardPeriod,
} from "../../services/dashboardService";
import { logout } from "../../services/authService";
import { colors as C } from "./dashboardStyles";
import {
  formatDate,
  money,
  compactMoney,
  statusColors,
  statusLabels,
} from "./DashboardCharts";

type Icon = keyof typeof Ionicons.glyphMap;
type Props = {
  user: { name: string; role: string } | null;
  data: DashboardData | null;
  period: DashboardPeriod;
  loading: boolean;
  refreshing: boolean;
  error: string;
  onPeriodChange: (period: DashboardPeriod) => void;
  onRefresh: () => void;
  onRetry: () => void;
};
const management: {
  title: string;
  icon: Icon;
  path: string;
  description: string;
}[] = [
  {
    title: "Duyệt đặt tour",
    icon: "checkmark-circle-outline",
    path: "/admin/tours",
    description: "Xác nhận và xử lý yêu cầu",
  },
  {
    title: "Khách hàng",
    icon: "people-outline",
    path: "/admin/users",
    description: "Tài khoản trong hệ thống",
  },
  {
    title: "Khách sạn",
    icon: "bed-outline",
    path: "/admin/hotels",
    description: "Quản lý lưu trú",
  },
  {
    title: "Dịch vụ",
    icon: "briefcase-outline",
    path: "/admin/services",
    description: "Dịch vụ bổ sung cho chuyến đi",
  },
  {
    title: "Đánh giá",
    icon: "star-outline",
    path: "/admin/reviews",
    description: "Phản hồi từ khách du lịch",
  },
  {
    title: "Phân tích",
    icon: "pie-chart-outline",
    path: "/admin/analytics",
    description: "Xem chi tiết hoạt động",
  },
  {
    title: "Hồ sơ cá nhân",
    icon: "person-circle-outline",
    path: "/profile",
    description: "Thông tin quản trị viên",
  },
];

function Touch({
  children,
  onPress,
  label,
  style,
  disabled = false,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label: string;
  style?: object;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        { opacity: disabled ? 0.45 : pressed ? 0.65 : 1 },
      ]}
    >
      {children}
    </Pressable>
  );
}

function MobileRevenueChart({ months }: { months: DashboardData["monthly"] }) {
  const max = Math.max(
    1,
    ...months.map((month) => Math.max(month.booked, month.paid))
  );
  return (
    <View style={{ gap: 16, marginBottom: 20 }}>
      <View style={m.row}>
        <View style={[m.statusDot, { backgroundColor: "#CBD9D5" }]} />
        <Text style={m.caption}>Giá trị tour</Text>
        <View style={[m.statusDot, { backgroundColor: C.teal }]} />
        <Text style={m.caption}>Đã thanh toán</Text>
      </View>
      {months.map((month) => (
        <View
          key={month.key}
          accessible
          accessibilityLabel={`Tháng ${month.key}, giá trị đặt tour ${money(
            month.booked
          )}, đã thanh toán ${money(month.paid)}`}
          style={{ gap: 6 }}
        >
          <View style={m.between}>
            <Text style={m.bookingMeta}>
              {month.key.split("-").reverse().join("/")}
            </Text>
            <Text style={m.statusCount}>{compactMoney(month.paid)}</Text>
          </View>
          <View
            style={{
              height: 6,
              backgroundColor: "#F0F4F2",
              borderRadius: 4,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${(month.booked / max) * 100}%`,
                height: 6,
                backgroundColor: "#CBD9D5",
                borderRadius: 4,
              }}
            />
            <View
              style={{
                position: "absolute",
                width: `${(month.paid / max) * 100}%`,
                height: 6,
                backgroundColor: C.teal,
                borderRadius: 4,
              }}
            />
          </View>
          <Text style={m.caption}>Giá trị tour: {money(month.booked)}</Text>
        </View>
      ))}
    </View>
  );
}

export default function MobileAdminDashboard({
  user,
  data,
  period,
  loading,
  refreshing,
  error,
  onPeriodChange,
  onRefresh,
  onRetry,
}: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const [more, setMore] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const scroll = useRef<ScrollView>(null);
  const navigate = (path: string) => {
    setMore(false);
    router.push(path as never);
  };
  const openBooking = (id: string) =>
    router.push({ pathname: "/admin/bookings", params: { bookingId: id } });
  const currentPeriod =
    period === "all" ? "Toàn bộ thời gian" : `${period} ngày gần đây`;
  const sectionHeading = (
    title: string,
    action?: string,
    onPress?: () => void
  ) => (
    <View style={m.sectionHeading}>
      <Text accessibilityRole="header" style={m.sectionTitle}>
        {title}
      </Text>
      {action && onPress && (
        <Touch label={action} onPress={onPress} style={m.textButton}>
          <Text style={m.link}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={C.teal} />
        </Touch>
      )}
    </View>
  );

  return (
    <SafeAreaView style={m.safe} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style="dark" />
      <View style={[m.header, landscape && m.landscapeHeader]}>
        <View style={m.brand}>
          <View style={m.brandMark}>
            <Ionicons name="compass-outline" size={23} color={C.teal} />
          </View>
          <View>
            <Text style={m.brandText}>
              travel<Text style={{ color: C.teal }}>.</Text>
            </Text>
            <Text style={m.brandLabel}>Quản trị chuyến đi</Text>
          </View>
        </View>
        <View style={m.row}>
          <Touch
            label="Thông báo"
            onPress={() => router.push("/notifications")}
            style={m.iconButton}
          >
            <Ionicons name="notifications-outline" size={23} color={C.ink} />
          </Touch>
          <Touch
            label="Hồ sơ quản trị viên"
            onPress={() => router.push("/profile")}
            style={m.avatar}
          >
            <Text style={m.avatarText}>{user?.name?.charAt(0) || "A"}</Text>
          </Touch>
        </View>
      </View>
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={[m.content, landscape && m.landscapeContent]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={C.teal}
          />
        }
      >
        <View style={landscape ? m.landscapeControls : m.controls}>
          <View style={[m.heading, landscape && { flex: 1 }]}>
            <View style={{ flex: 1 }}>
              <Text
                accessibilityRole="header"
                style={[m.title, landscape && { fontSize: 22 }]}
              >
                Tổng quan
              </Text>
              {!landscape && (
                <Text style={m.greeting}>
                  Chào {user?.name || "quản trị viên"}
                </Text>
              )}
            </View>
            <Touch
              label="Làm mới tổng quan"
              disabled={loading || refreshing}
              onPress={onRefresh}
              style={m.iconButton}
            >
              {refreshing ? (
                <ActivityIndicator color={C.teal} />
              ) : (
                <Ionicons name="refresh-outline" size={21} color={C.muted} />
              )}
            </Touch>
          </View>
          <View
            accessibilityLabel="Khoảng thời gian báo cáo"
            style={[m.periods, landscape && { flex: 1.3 }]}
          >
            {(["30", "90", "all"] as DashboardPeriod[]).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: period === value }}
                onPress={() => onPeriodChange(value)}
                style={({ pressed }) => [
                  m.period,
                  value === period && m.periodSelected,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Text
                  style={[m.periodText, value === period && { color: C.teal }]}
                >
                  {value === "all" ? "Tất cả" : `${value} ngày`}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        {!!error && (
          <View accessibilityRole="alert" style={m.error}>
            <Text style={m.errorText}>{error}</Text>
            <Touch label="Thử tải lại" onPress={onRetry} style={m.textButton}>
              <Text style={m.link}>Thử lại</Text>
            </Touch>
          </View>
        )}
        {loading ? (
          <View accessibilityLabel="Đang tải tổng quan" style={m.skeletonWrap}>
            <View style={[m.skeleton, { height: 164 }]} />
            <View style={[m.skeleton, { height: 86 }]} />
            <View style={[m.skeleton, { height: 200 }]} />
            <Text style={m.caption}>Đang cập nhật hoạt động chuyến đi…</Text>
          </View>
        ) : (
          data && (
            <>
              {data.pendingAllTime > 0 && (
                <Touch
                  label={`Xem ${data.pendingAllTime} đơn chờ xác nhận`}
                  onPress={() =>
                    router.push({
                      pathname: "/admin/bookings",
                      params: { status: "pending" },
                    })
                  }
                  style={{
                    ...m.pending,
                    ...(landscape
                      ? { minHeight: 56, paddingVertical: 10 }
                      : {}),
                  }}
                >
                  <View style={m.pendingIcon}>
                    <Ionicons name="time-outline" size={22} color="#956216" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={m.pendingTitle}>
                      {data.pendingAllTime} đơn cần xác nhận
                    </Text>
                    {!landscape && (
                      <Text style={m.pendingCaption}>
                        Hàng đợi toàn hệ thống
                      </Text>
                    )}
                  </View>
                  <Ionicons name="arrow-forward" size={20} color="#956216" />
                </Touch>
              )}
              <View
                style={[
                  m.heroRow,
                  landscape && { flexDirection: "row", alignItems: "stretch" },
                ]}
              >
                <View style={[m.revenue, landscape && { flex: 1.2 }]}>
                  <View style={m.between}>
                    <Text style={m.revenueLabel}>Tiền đã thanh toán</Text>
                    <Ionicons name="wallet-outline" size={21} color="#CCE8DF" />
                  </View>
                  <Text style={m.revenueValue}>{money(data.summary.paid)}</Text>
                  <Text style={m.revenueCaption}>
                    {currentPeriod} · Không gồm đơn hủy
                  </Text>
                  <View style={m.revenueDivider} />
                  <View style={m.between}>
                    <Text style={m.revenueCaption}>Giá trị đặt tour</Text>
                    <Text style={m.bookedValue}>
                      {money(data.summary.booked)}
                    </Text>
                  </View>
                </View>
                <View style={[m.statStrip, landscape && { flex: 1 }]}>
                  {[
                    {
                      value: data.summary.bookings,
                      label: "Đơn đặt tour",
                      icon: "receipt-outline" as Icon,
                      action: () => navigate("/admin/bookings"),
                    },
                    {
                      value: data.summary.travelers,
                      label: "Lượt khách",
                      icon: "people-outline" as Icon,
                      action: () => navigate("/admin/statistics"),
                    },
                    {
                      value: data.catalog.tours,
                      label: "Tour đang có",
                      icon: "map-outline" as Icon,
                      action: () => navigate("/all-tours"),
                    },
                  ].map((item, index) => (
                    <Touch
                      key={item.label}
                      label={`${item.value} ${item.label}`}
                      onPress={item.action}
                      style={{ ...m.stat, ...(index ? m.statBorder : {}) }}
                    >
                      <Ionicons name={item.icon} size={20} color={C.muted} />
                      <Text style={m.statValue}>{item.value}</Text>
                      <Text style={m.statLabel}>{item.label}</Text>
                    </Touch>
                  ))}
                </View>
              </View>
              <View style={m.shortcuts}>
                {management.slice(0, 4).map((item) => (
                  <Touch
                    key={item.path}
                    label={item.title}
                    onPress={() => navigate(item.path)}
                    style={m.shortcut}
                  >
                    <View style={m.shortcutIcon}>
                      <Ionicons name={item.icon} size={23} color={C.teal} />
                    </View>
                    <Text style={m.shortcutText}>
                      {item.title === "Duyệt đặt tour"
                        ? "Duyệt đơn"
                        : item.title}
                    </Text>
                  </Touch>
                ))}
              </View>
              <View>
                {sectionHeading("Đơn gần đây", "Xem tất cả", () =>
                  navigate("/admin/bookings")
                )}
                <Text style={m.sectionCaption}>
                  {currentPeriod} · 3 đơn mới nhất
                </Text>
                <View style={m.list}>
                  {data.recent.slice(0, 3).map((booking, index) => (
                    <Touch
                      key={booking.id}
                      label={`Xem đơn ${booking.customer}, ${booking.tour}`}
                      onPress={() => openBooking(booking.id)}
                      style={{ ...m.booking, ...(index ? m.listBorder : {}) }}
                    >
                      <View style={m.between}>
                        <Text style={m.bookingCode}>
                          #{booking.id.slice(-6).toUpperCase()}
                        </Text>
                        <View
                          style={[
                            m.badge,
                            {
                              backgroundColor:
                                statusColors[booking.status].background,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              m.badgeText,
                              { color: statusColors[booking.status].text },
                            ]}
                          >
                            {statusLabels[booking.status]}
                          </Text>
                        </View>
                      </View>
                      <Text style={m.bookingTitle}>{booking.tour}</Text>
                      <View style={m.metaRow}>
                        <Ionicons
                          name="person-outline"
                          size={14}
                          color={C.muted}
                        />
                        <Text style={m.bookingMeta}>{booking.customer}</Text>
                      </View>
                      <View style={m.metaRow}>
                        <Ionicons
                          name="calendar-outline"
                          size={14}
                          color={C.muted}
                        />
                        <Text style={m.bookingMeta}>
                          {formatDate(booking.startDate)} ·{" "}
                          {booking.numberOfPeople} khách
                        </Text>
                      </View>
                      <View style={[m.between, { marginTop: 6 }]}>
                        <Text style={m.bookingPrice}>
                          {money(booking.totalPrice)}
                        </Text>
                        <View style={m.row}>
                          <Text style={m.bookingPayment}>
                            {booking.paymentStatus === "paid"
                              ? "Đã thanh toán"
                              : booking.paymentStatus === "refunded"
                              ? "Đã hoàn tiền"
                              : "Chưa thanh toán"}
                          </Text>
                          <Ionicons
                            name="chevron-forward"
                            size={17}
                            color={C.muted}
                          />
                        </View>
                      </View>
                    </Touch>
                  ))}
                  {!data.recent.length && (
                    <Text style={m.empty}>
                      Chưa có đơn đặt tour trong thời gian này.
                    </Text>
                  )}
                </View>
              </View>
              <View>
                {sectionHeading("Sắp khởi hành")}
                <Text style={m.sectionCaption}>
                  Đơn đã xác nhận · toàn hệ thống
                </Text>
                <View style={m.list}>
                  {data.upcoming.map((booking, index) => (
                    <Touch
                      key={booking.id}
                      label={`Xem chuyến ${booking.tour}, ${formatDate(
                        booking.startDate
                      )}`}
                      onPress={() => openBooking(booking.id)}
                      style={{ ...m.departure, ...(index ? m.listBorder : {}) }}
                    >
                      <View style={m.dateBlock}>
                        <Text style={m.dateDay}>
                          {formatDate(booking.startDate).split("/")[0]}
                        </Text>
                        <Text style={m.dateMonth}>
                          TH{formatDate(booking.startDate).split("/")[1]}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={m.departureName}>{booking.tour}</Text>
                        <Text style={m.bookingMeta}>
                          {formatDate(booking.startDate)} ·{" "}
                          {booking.numberOfPeople} khách
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={C.muted}
                      />
                    </Touch>
                  ))}
                  {!data.upcoming.length && (
                    <Text style={m.empty}>
                      Chưa có chuyến đã xác nhận sắp khởi hành.
                    </Text>
                  )}
                </View>
              </View>
              <View style={m.insights}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showChart }}
                  onPress={() => setShowChart(!showChart)}
                  style={({ pressed }) => [
                    m.insightsToggle,
                    pressed && { opacity: 0.65 },
                  ]}
                >
                  <View style={m.row}>
                    <Ionicons
                      name="bar-chart-outline"
                      size={22}
                      color={C.teal}
                    />
                    <View>
                      <Text style={m.insightsTitle}>Hiệu quả kinh doanh</Text>
                      <Text style={m.caption}>Xu hướng và trạng thái đơn</Text>
                    </View>
                  </View>
                  <Ionicons
                    name={showChart ? "chevron-up" : "chevron-down"}
                    size={20}
                    color={C.muted}
                  />
                </Pressable>
                {showChart && (
                  <View style={m.insightsBody}>
                    <Text style={m.sectionTitle}>Trạng thái đặt tour</Text>
                    {data.statuses.map((item) => (
                      <View key={item.status} style={m.statusRow}>
                        <View
                          style={[
                            m.statusDot,
                            { backgroundColor: statusColors[item.status].bar },
                          ]}
                        />
                        <Text style={[m.bookingMeta, { flex: 1 }]}>
                          {statusLabels[item.status]}
                        </Text>
                        <Text style={m.statusCount}>{item.count}</Text>
                      </View>
                    ))}
                    <Text style={[m.sectionTitle, { marginTop: 20 }]}>
                      Xu hướng 6 tháng
                    </Text>
                    <Text style={[m.caption, { marginBottom: 18 }]}>
                      Trong thời gian đã chọn · theo ngày tạo đơn
                    </Text>
                    <MobileRevenueChart months={data.monthly} />
                    <Text style={m.caption}>
                      Giá trị đặt tour gồm cả đơn chưa thanh toán. Số tiền phân
                      theo ngày tạo đơn, chưa phải ngày thu tiền.
                    </Text>
                  </View>
                )}
              </View>
              {!!data.popular.length && (
                <View>
                  {sectionHeading("Tour được quan tâm")}
                  <Text style={m.sectionCaption}>
                    Theo số đơn chưa hủy · {currentPeriod.toLowerCase()}
                  </Text>
                  <View style={m.list}>
                    {data.popular.map((tour, index) => (
                      <Touch
                        key={tour.id}
                        label={`Xem tour ${tour.name}`}
                        onPress={() =>
                          router.push({
                            pathname: "/tour-detail",
                            params: { id: tour.id },
                          })
                        }
                        style={{
                          ...m.departure,
                          ...(index ? m.listBorder : {}),
                        }}
                      >
                        {tour.image ? (
                          <Image
                            source={{ uri: tour.image }}
                            accessibilityLabel={tour.destination}
                            style={m.tourImage}
                          />
                        ) : (
                          <View style={m.dateBlock}>
                            <Ionicons
                              name="map-outline"
                              size={22}
                              color={C.teal}
                            />
                          </View>
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={m.departureName}>{tour.name}</Text>
                          <Text style={m.bookingMeta}>
                            {tour.bookings} đơn · {tour.travelers} khách
                          </Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={18}
                          color={C.muted}
                        />
                      </Touch>
                    ))}
                  </View>
                </View>
              )}
              <Text style={m.updated}>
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
      <View style={[m.bottomNav, landscape && m.landscapeNav]}>
        {[
          {
            label: "Tổng quan",
            icon: "grid-outline" as Icon,
            active: true,
            action: () => scroll.current?.scrollTo({ y: 0, animated: false }),
          },
          {
            label: "Đặt tour",
            icon: "receipt-outline" as Icon,
            active: false,
            action: () => navigate("/admin/bookings"),
          },
          {
            label: "Báo cáo",
            icon: "bar-chart-outline" as Icon,
            active: false,
            action: () => navigate("/admin/statistics"),
          },
          {
            label: "Thêm",
            icon: "apps-outline" as Icon,
            active: more,
            action: () => setMore(true),
          },
        ].map((tab) => (
          <Pressable
            key={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab.active }}
            onPress={tab.action}
            style={({ pressed }) => [m.tab, pressed && { opacity: 0.65 }]}
          >
            <View
              style={[m.tabIcon, tab.active && { backgroundColor: "#E1F0EA" }]}
            >
              <Ionicons
                name={tab.icon}
                size={22}
                color={tab.active ? C.teal : C.muted}
              />
            </View>
            <Text
              style={[
                m.tabLabel,
                tab.active && { color: C.teal, fontWeight: "700" },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Modal
        transparent
        visible={more}
        animationType="none"
        onRequestClose={() => setMore(false)}
      >
        <View style={m.modalOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng mục quản lý"
            style={StyleSheet.absoluteFillObject}
            onPress={() => setMore(false)}
          />
          <View
            accessibilityViewIsModal
            style={[
              m.sheet,
              {
                maxHeight: height - insets.top - 16,
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            <View style={m.sheetHandle} />
            <View style={m.sheetHeading}>
              <Text accessibilityRole="header" style={m.sectionTitle}>
                Quản lý hệ thống
              </Text>
              <Touch
                label="Đóng"
                onPress={() => setMore(false)}
                style={m.iconButton}
              >
                <Ionicons name="close" size={24} color={C.ink} />
              </Touch>
            </View>
            <ScrollView>
              {management.map((item) => (
                <Touch
                  key={item.path}
                  label={item.title}
                  onPress={() => navigate(item.path)}
                  style={m.managementRow}
                >
                  <View style={m.shortcutIcon}>
                    <Ionicons name={item.icon} size={22} color={C.teal} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={m.departureName}>{item.title}</Text>
                    <Text style={m.caption}>{item.description}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.muted} />
                </Touch>
              ))}
              <Touch
                label="Đăng xuất"
                onPress={() => {
                  setMore(false);
                  setLogoutError("");
                  setConfirmLogout(true);
                }}
                style={m.managementRow}
              >
                <Ionicons name="log-out-outline" size={22} color={C.danger} />
                <Text style={[m.departureName, { color: C.danger }]}>
                  Đăng xuất
                </Text>
              </Touch>
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        transparent
        visible={confirmLogout}
        animationType="none"
        onRequestClose={() => {
          if (!loggingOut) setConfirmLogout(false);
        }}
      >
        <View style={m.confirmOverlay}>
          <View style={m.confirmCard}>
            <Ionicons name="log-out-outline" size={28} color={C.teal} />
            <Text style={m.sectionTitle}>Đăng xuất tài khoản?</Text>
            <Text style={m.bookingMeta}>
              Bạn có thể đăng nhập lại để tiếp tục quản lý.
            </Text>
            {!!logoutError && <Text style={m.errorText}>{logoutError}</Text>}
            <View style={m.row}>
              <Touch
                label="Ở lại"
                disabled={loggingOut}
                onPress={() => setConfirmLogout(false)}
                style={m.cancelButton}
              >
                <Text style={m.link}>Ở lại</Text>
              </Touch>
              <Touch
                label="Xác nhận đăng xuất"
                disabled={loggingOut}
                onPress={async () => {
                  setLoggingOut(true);
                  try {
                    await logout();
                    setConfirmLogout(false);
                    router.replace("/login");
                  } catch {
                    setLogoutError("Chưa thể đăng xuất. Vui lòng thử lại.");
                  } finally {
                    setLoggingOut(false);
                  }
                }}
                style={m.logoutButton}
              >
                {loggingOut ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <Text style={m.logoutText}>Đăng xuất</Text>
                )}
              </Touch>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const m = StyleSheet.create({
  controls: { gap: 20 },
  landscapeControls: { flexDirection: "row", gap: 20, alignItems: "center" },
  safe: { flex: 1, backgroundColor: "#F4F7F7" },
  header: {
    minHeight: 68,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: C.white,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  landscapeHeader: { minHeight: 52, paddingVertical: 2 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: "#E5F1EC",
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    fontSize: 25,
    fontWeight: "800",
    color: C.ink,
    letterSpacing: -1,
  },
  brandLabel: { fontSize: 11, color: C.muted, marginTop: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    backgroundColor: "#E9EFED",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 16, color: C.teal, fontWeight: "700" },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 20,
    maxWidth: 820,
    width: "100%",
    alignSelf: "center",
  },
  landscapeContent: { paddingTop: 16, gap: 16 },
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 27, fontWeight: "700", color: C.ink, letterSpacing: -0.6 },
  greeting: { fontSize: 13, lineHeight: 20, color: C.muted, marginTop: 4 },
  periods: {
    backgroundColor: "#E8EEEE",
    borderRadius: 13,
    padding: 4,
    flexDirection: "row",
    gap: 4,
  },
  period: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  periodSelected: { backgroundColor: C.white },
  periodText: { fontSize: 14, color: C.muted, fontWeight: "600" },
  heroRow: { gap: 14 },
  revenue: {
    padding: 20,
    borderRadius: 22,
    backgroundColor: "#09685E",
    gap: 8,
  },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  revenueLabel: { fontSize: 14, color: "#DAF0E8" },
  revenueValue: {
    fontSize: 32,
    letterSpacing: -0.8,
    fontWeight: "700",
    color: C.white,
    fontVariant: ["tabular-nums"],
    marginTop: 4,
  },
  revenueCaption: { color: "#D0EBE1", fontSize: 12, lineHeight: 19 },
  revenueDivider: { height: 1, backgroundColor: "#3B8B7F", marginVertical: 6 },
  bookedValue: {
    color: C.white,
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  statStrip: {
    flexDirection: "row",
    backgroundColor: C.white,
    borderRadius: 18,
    paddingVertical: 14,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 6,
  },
  statBorder: { borderLeftWidth: 1, borderColor: C.line },
  statValue: {
    color: C.ink,
    fontSize: 24,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    color: C.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
  pending: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FBF3E1",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 72,
  },
  pendingIcon: {
    width: 38,
    height: 38,
    backgroundColor: "#F5E7C7",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  pendingTitle: {
    fontSize: 15,
    color: "#805717",
    fontWeight: "600",
    lineHeight: 21,
  },
  pendingCaption: {
    color: "#826B42",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  shortcuts: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  shortcut: { flex: 1, alignItems: "center", gap: 8, minHeight: 78 },
  shortcutIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E5EFEB",
    borderRadius: 16,
  },
  shortcutText: {
    fontSize: 12,
    lineHeight: 18,
    color: C.ink,
    textAlign: "center",
    fontWeight: "500",
  },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: C.ink,
    letterSpacing: -0.3,
  },
  textButton: {
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: 2,
  },
  link: { fontSize: 13, fontWeight: "600", color: C.teal },
  sectionCaption: {
    fontSize: 12,
    lineHeight: 18,
    color: C.muted,
    marginBottom: 12,
  },
  list: { backgroundColor: C.white, borderRadius: 18, overflow: "hidden" },
  booking: { padding: 16, gap: 8 },
  listBorder: { borderTopWidth: 1, borderColor: C.line },
  bookingCode: { fontSize: 12, color: C.muted, letterSpacing: 0.4 },
  badge: { borderRadius: 6, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  bookingTitle: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "600",
    color: C.ink,
  },
  metaRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  bookingMeta: { fontSize: 13, color: C.muted, lineHeight: 20 },
  bookingPrice: {
    fontSize: 17,
    color: C.ink,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  bookingPayment: { fontSize: 11, color: C.muted },
  departure: {
    padding: 16,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    minHeight: 86,
  },
  departureName: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
    color: C.ink,
  },
  dateBlock: {
    width: 48,
    minHeight: 54,
    backgroundColor: "#EEF5F1",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  dateDay: { fontSize: 24, color: C.teal, fontWeight: "700" },
  dateMonth: { fontSize: 11, fontWeight: "600", color: C.teal },
  tourImage: { width: 54, height: 60, borderRadius: 12 },
  insights: { backgroundColor: C.white, borderRadius: 18 },
  insightsToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    minHeight: 78,
    gap: 8,
  },
  insightsTitle: { fontSize: 15, color: C.ink, fontWeight: "600" },
  insightsBody: { padding: 16, paddingTop: 0 },
  caption: { fontSize: 12, color: C.muted, lineHeight: 19 },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
  },
  statusDot: { width: 9, height: 9, borderRadius: 4 },
  statusCount: { fontSize: 15, fontWeight: "600", color: C.ink },
  updated: {
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center",
    color: C.muted,
  },
  empty: { fontSize: 14, lineHeight: 22, color: C.muted, padding: 20 },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 5,
    minHeight: 67,
  },
  landscapeNav: { minHeight: 54, paddingVertical: 3 },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minHeight: 48,
  },
  tabIcon: {
    width: 50,
    height: 30,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: { fontSize: 11, color: C.muted },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(14,34,45,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: C.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxWidth: 620,
    width: "100%",
    alignSelf: "center",
  },
  sheetHandle: {
    height: 4,
    width: 36,
    borderRadius: 4,
    backgroundColor: "#CDD8D6",
    alignSelf: "center",
    marginTop: 10,
  },
  sheetHeading: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  managementRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 64,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: "rgba(14,34,45,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  confirmCard: {
    padding: 24,
    backgroundColor: C.white,
    borderRadius: 22,
    gap: 16,
    maxWidth: 420,
    width: "100%",
  },
  cancelButton: {
    flex: 1,
    minHeight: 48,
    backgroundColor: "#EFF4F2",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButton: {
    flex: 1,
    minHeight: 48,
    backgroundColor: C.teal,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: { fontSize: 15, fontWeight: "600", color: C.white },
  error: { padding: 16, gap: 4, borderRadius: 16, backgroundColor: "#FFF0ED" },
  errorText: { fontSize: 14, lineHeight: 21, color: C.danger },
  skeletonWrap: { gap: 16 },
  skeleton: { backgroundColor: "#E2EAE7", borderRadius: 20 },
});
