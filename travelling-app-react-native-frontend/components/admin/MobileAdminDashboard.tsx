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
import { LinearGradient } from "expo-linear-gradient";
import {
  DashboardData,
  DashboardPeriod,
} from "../../services/dashboardService";
import { logout } from "../../services/authService";
import { colors as baseColors } from "./dashboardStyles";
import {
  formatDate,
  money,
  statusColors,
  statusLabels,
} from "./DashboardCharts";
import MobileRevenueChart from "./MobileRevenueChart";
import UserAvatar from "../UserAvatar";
import BookingTrendChart from "./BookingTrendChart";

const C = {
  ...baseColors,
  ink: "#103B37",
  muted: "#627973",
  teal: "#00846B",
  line: "#E5EFEB",
};

type Icon = keyof typeof Ionicons.glyphMap;
type Props = {
  user: { name: string; role: string; avatarUrl?: string } | null;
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
        {
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      {children}
    </Pressable>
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
    onPress?: () => void,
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
      <View pointerEvents="none" accessible={false} style={m.scenery}>
        <Image
          source={require("../../assets/admin/mint-mountains.png")}
          style={[
            StyleSheet.absoluteFillObject,
            {
              width: "100%",
              height: "100%",
              transform: [{ translateX: width * 0.2 }],
            },
          ]}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["#F2FAF7", "rgba(242,250,247,0)"]}
          locations={[0.1, 0.5]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFillObject}
        />
        <LinearGradient
          colors={[
            "rgba(242,251,248,0.1)",
            "rgba(242,251,248,0.25)",
            "#F2FAF7",
          ]}
          locations={[0, 0.5, 1]}
          style={StyleSheet.absoluteFillObject}
        />
      </View>
      <View style={[m.header, landscape && m.landscapeHeader]}>
        <View style={m.brand}>
          <View style={m.brandMark}>
            <Ionicons name="paper-plane-outline" size={25} color={C.teal} />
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
            <UserAvatar name={user?.name} uri={user?.avatarUrl} size={42} />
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
                  style={[m.periodText, value === period && { color: C.white }]}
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
                  <View style={m.pendingAction}>
                    <Text style={m.pendingActionText}>Duyệt đơn</Text>
                    <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                  </View>
                </Touch>
              )}
              <View
                style={[
                  m.heroRow,
                  landscape && { flexDirection: "row", alignItems: "stretch" },
                ]}
              >
                <View style={[m.revenue, landscape && { flex: 1.2 }]}>
                  <Image
                    accessible={false}
                    source={require("../../assets/admin/emerald-balloon.png")}
                    style={m.revenueArt}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    pointerEvents="none"
                    colors={[
                      "#00685F",
                      "rgba(0,107,92,0.92)",
                      "rgba(0,114,94,0.12)",
                      "rgba(0,114,94,0)",
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    locations={[0, 0.4, 0.78, 1]}
                    style={[
                      StyleSheet.absoluteFillObject,
                      { borderRadius: 24 },
                    ]}
                  />
                  <View style={m.between}>
                    <View style={m.row}>
                      <Ionicons
                        name="wallet-outline"
                        size={20}
                        color="#E3FFF4"
                      />
                      <Text style={m.revenueLabel}>Tiền đã thanh toán</Text>
                    </View>
                  </View>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={m.revenueValue}
                  >
                    {money(data.summary.paid)}
                  </Text>
                  <Text style={m.revenueCaption}>
                    {currentPeriod} · Không gồm đơn hủy
                  </Text>
                  <View style={m.revenueDivider} />
                  <View style={[m.between, m.revenueFooter]}>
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
                    {
                      value: data.catalog.reviews
                        ? data.catalog.rating.toLocaleString("vi-VN", {
                            maximumFractionDigits: 1,
                          })
                        : "—",
                      label: "Đánh giá TB",
                      icon: "star-outline" as Icon,
                      action: () => navigate("/admin/reviews"),
                    },
                  ].map((item, index) => (
                    <Touch
                      key={item.label}
                      label={`${item.value} ${item.label}`}
                      onPress={item.action}
                      style={{ ...m.stat, ...(index ? m.statBorder : {}) }}
                    >
                      <View style={m.statIcon}>
                        <Ionicons name={item.icon} size={22} color="#009B72" />
                      </View>
                      <Text style={m.statValue}>{item.value}</Text>
                      <Text style={m.statLabel}>{item.label}</Text>
                    </Touch>
                  ))}
                </View>
              </View>
              <BookingTrendChart key={period} data={data} />
              <View style={m.quickHeading}>
                <Ionicons name="flash" size={22} color="#00A37B" />
                <Text accessibilityRole="header" style={m.sectionTitle}>
                  Thao tác nhanh
                </Text>
              </View>
              <View style={m.shortcuts}>
                {management.slice(0, 4).map((item) => (
                  <Touch
                    key={item.path}
                    label={item.title}
                    onPress={() => navigate(item.path)}
                    style={{
                      ...m.shortcut,
                      ...(item.path === "/admin/tours"
                        ? m.shortcutFeatured
                        : {}),
                    }}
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
                  navigate("/admin/bookings"),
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
                        booking.startDate,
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
            icon: "home" as Icon,
            active: !more,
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
            style={({ pressed }) => [
              m.tab,
              tab.active && m.tabActive,
              pressed && { opacity: 0.65 },
            ]}
          >
            <View style={m.tabIcon}>
              <Ionicons
                name={tab.icon}
                size={22}
                color={tab.active ? C.white : C.muted}
              />
            </View>
            <Text
              style={[
                m.tabLabel,
                tab.active && { color: C.white, fontWeight: "700" },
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
  safe: { flex: 1, backgroundColor: "#F2FAF7" },
  scenery: {
    position: "absolute",
    top: 78,
    left: 0,
    right: 0,
    height: 180,
    overflow: "hidden",
  },
  header: {
    minHeight: 80,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(242,251,248,0.65)",
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  landscapeHeader: { minHeight: 52, paddingVertical: 2 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#CFF6E8",
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    fontSize: 28,
    fontWeight: "800",
    color: C.ink,
    letterSpacing: -1,
  },
  brandLabel: { fontSize: 11, color: "#506B65", marginTop: 1 },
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
    backgroundColor: "rgba(222,251,240,0.85)",
    borderWidth: 1,
    borderColor: "#FFFFFF",
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 16, color: C.teal, fontWeight: "700" },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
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
  title: { fontSize: 32, fontWeight: "800", color: C.ink, letterSpacing: -0.9 },
  greeting: { fontSize: 13, lineHeight: 20, color: "#4B6861", marginTop: 4 },
  periods: {
    backgroundColor: "rgba(255,255,255,0.58)",
    borderColor: "#FFFFFF",
    borderWidth: 1.5,
    borderRadius: 30,
    padding: 4,
    flexDirection: "row",
    gap: 4,
  },
  period: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  periodSelected: {
    backgroundColor: "#00846B",
    shadowColor: "#00816D",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 2,
  },
  periodText: { fontSize: 14, color: C.muted, fontWeight: "600" },
  heroRow: { gap: 14 },
  revenue: {
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#006B5D",
    shadowColor: "#007D68",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 5,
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
  revenueArt: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "65%",
    height: "100%",
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
  },
  revenueFooter: {
    backgroundColor: "rgba(0,62,56,0.42)",
    marginHorizontal: -20,
    marginBottom: -20,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  revenueCaption: { color: "#E3F5ED", fontSize: 12, lineHeight: 19 },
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
    borderRadius: 24,
    paddingVertical: 16,
    shadowColor: "#147B70",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 6,
  },
  statBorder: { borderLeftWidth: 1, borderColor: C.line },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#E1FAEE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  statValue: {
    color: C.ink,
    fontSize: 24,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    color: C.muted,
    fontSize: 11,
    textAlign: "center",
    lineHeight: 18,
  },
  pending: {
    padding: 12,
    borderRadius: 20,
    backgroundColor: "#FFF3DD",
    borderWidth: 1,
    borderColor: "#FFFCF2",
    shadowColor: "#B58B46",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 78,
  },
  pendingIcon: {
    width: 32,
    height: 32,
    backgroundColor: "#F5E7C7",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  pendingTitle: {
    fontSize: 13,
    color: "#68481A",
    fontWeight: "700",
    lineHeight: 21,
  },
  pendingCaption: {
    color: "#826B42",
    fontSize: 10,
    lineHeight: 18,
    marginTop: 2,
  },
  shortcuts: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  pendingAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#B96505",
    borderRadius: 12,
    minHeight: 40,
    paddingHorizontal: 9,
  },
  pendingActionText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  quickHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: -8,
  },
  shortcut: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 92,
    backgroundColor: "rgba(255,255,255,0.94)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#FFFFFF",
    shadowColor: "#147B70",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 2,
  },
  shortcutFeatured: { backgroundColor: "#D6F7EB" },
  shortcutIcon: {
    width: 40,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    borderRadius: 12,
  },
  shortcutText: {
    fontSize: 11,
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
  list: { backgroundColor: C.white, borderRadius: 22, overflow: "hidden" },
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
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "#FFFFFF",
    marginHorizontal: 10,
    marginBottom: 6,
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 6,
    minHeight: 72,
    shadowColor: "#147B70",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
  landscapeNav: { minHeight: 54, paddingVertical: 3 },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minHeight: 48,
    borderRadius: 19,
    paddingVertical: 5,
  },
  tabActive: {
    backgroundColor: "#00846D",
    shadowColor: "#00846D",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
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
