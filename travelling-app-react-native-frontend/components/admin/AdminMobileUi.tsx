import React from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

export const adminColors = {
  canvas: "#F2FAF7",
  ink: "#103B37",
  muted: "#607970",
  primary: "#00846B",
  soft: "#E0F6EC",
  line: "#E2EEE7",
  danger: "#B42318",
  white: "#FFFFFF",
};
export const adminShadow = {
  shadowColor: "#147B70",
  shadowOffset: { width: 0, height: 5 },
  shadowOpacity: 0.07,
  shadowRadius: 14,
  elevation: 2,
};

export function AdminBackdrop() {
  return (
    <View pointerEvents="none" accessible={false} style={u.backdrop}>
      <Image
        source={require("../../assets/admin/mint-mountains.png")}
        resizeMode="cover"
        style={[
          StyleSheet.absoluteFillObject,
          { width: "100%", height: "100%", opacity: 0.48 },
        ]}
      />
      <LinearGradient
        colors={["rgba(242,250,247,0.4)", adminColors.canvas]}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
}

export function AdminHeader({
  title,
  subtitle = "Quản trị du lịch",
  count,
  onRefresh,
  refreshing = false,
}: {
  title: string;
  subtitle?: string;
  count?: number;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const router = useRouter();
  return (
    <View style={u.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại tổng quan"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/admin")
        }
        style={({ pressed }) => [u.iconButton, pressed && u.pressed]}
      >
        <Ionicons name="arrow-back" size={21} color={adminColors.ink} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text accessibilityRole="header" style={u.title}>
          {title}
        </Text>
        <Text style={u.caption}>{subtitle}</Text>
      </View>
      {count !== undefined && (
        <View style={u.count}>
          <Text style={u.countText}>{count}</Text>
        </View>
      )}
      {onRefresh && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Làm mới dữ liệu"
          disabled={refreshing}
          onPress={onRefresh}
          style={({ pressed }) => [u.iconButton, pressed && u.pressed]}
        >
          {refreshing ? (
            <ActivityIndicator color={adminColors.primary} />
          ) : (
            <Ionicons
              name="refresh-outline"
              size={20}
              color={adminColors.primary}
            />
          )}
        </Pressable>
      )}
    </View>
  );
}

/** Only the compact header stays fixed. Filters, summaries and records scroll together. */
export function AdminPage({
  title,
  subtitle,
  count,
  children,
  overlay,
  refreshing = false,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  count?: number;
  children: React.ReactNode;
  overlay?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <SafeAreaView style={u.safe} edges={["top", "bottom", "left", "right"]}>
      <StatusBar style="dark" />
      <AdminBackdrop />
      <AdminHeader
        title={title}
        subtitle={subtitle}
        count={count}
        refreshing={refreshing}
        onRefresh={onRefresh}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={u.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={adminColors.primary}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {overlay}
    </SafeAreaView>
  );
}

export function AdminLoading({
  label = "Đang tải dữ liệu…",
}: {
  label?: string;
}) {
  return (
    <View accessibilityLabel={label} style={u.loading}>
      <ActivityIndicator color={adminColors.primary} />
      <Text style={u.caption}>{label}</Text>
    </View>
  );
}

export function AdminModalFrame({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[
        style,
        {
          flex: 1,
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 12),
          paddingHorizontal: 12,
        },
      ]}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

export function AdminGlyph({
  name,
  size = 18,
  color = adminColors.primary,
}: {
  name: keyof typeof Ionicons.glyphMap;
  size?: number;
  color?: string;
}) {
  return (
    <Ionicons
      name={name}
      size={size}
      color={color}
      style={{ marginRight: 6 }}
    />
  );
}

export function AdminModalTitle({
  title,
  onClose,
}: {
  title: string;
  onClose: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: 8,
      }}
    >
      <Text
        style={{
          flex: 1,
          fontSize: 18,
          fontWeight: "700",
          color: adminColors.ink,
        }}
      >
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đóng cửa sổ"
        onPress={onClose}
        style={({ pressed }) => [u.iconButton, pressed && u.pressed]}
      >
        <Ionicons name="close" size={23} color={adminColors.muted} />
      </Pressable>
    </View>
  );
}

/** Shared list/form styles retain each module's existing data and action logic. */
export function createAdminListStyles<
  T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>,
>(
  legacy: T & StyleSheet.NamedStyles<any>,
  { insetList = false, inlineSearch = false } = {},
): T {
  const overrides: Record<string, object> = {
    container: { flex: 1, backgroundColor: adminColors.canvas },
    loadingContainer: { backgroundColor: adminColors.canvas },
    content: {
      flex: 0,
      backgroundColor: "transparent",
      paddingHorizontal: insetList ? 16 : 0,
    },
    searchContainer: {
      backgroundColor: inlineSearch ? "#FFFFFF" : "transparent",
      flexDirection: inlineSearch ? "row" : "column",
      marginHorizontal: inlineSearch ? 16 : 0,
      paddingHorizontal: inlineSearch ? 12 : 16,
      paddingVertical: 8,
      marginBottom: 0,
      borderBottomWidth: 0,
      gap: 8,
    },
    searchRow: { marginBottom: 0, gap: 8 },
    searchBox: {
      minHeight: 44,
      minWidth: 0,
      marginBottom: 0,
      borderRadius: 15,
      borderColor: adminColors.line,
      backgroundColor: "#FFFFFF",
      paddingHorizontal: 12,
      shadowOpacity: 0,
      elevation: 0,
    },
    searchInput: {
      minHeight: 44,
      minWidth: 0,
      paddingVertical: 8,
      fontSize: 14,
      color: adminColors.ink,
    },
    searchButton: {
      minHeight: 44,
      paddingHorizontal: 12,
      minWidth: 56,
      backgroundColor: adminColors.primary,
    },
    addButton: {
      minHeight: 44,
      paddingVertical: 11,
      backgroundColor: adminColors.primary,
      shadowOpacity: 0,
      elevation: 0,
    },
    filterContainer: {
      flexGrow: 0,
      flexShrink: 0,
      paddingHorizontal: 16,
      paddingVertical: 8,
      marginBottom: 0,
    },
    filterTabs: { gap: 6 },
    filterScroll: { maxHeight: undefined, flexGrow: 0, flexShrink: 0 },
    filterChip: {
      minHeight: 44,
      justifyContent: "center",
      borderRadius: 22,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    filterChipText: { fontSize: 12 },
    serviceIconContainer: { width: 40, height: 40, borderRadius: 14 },
    serviceIcon: { fontSize: 22 },
    filterTab: {
      minHeight: 44,
      paddingVertical: 11,
      paddingHorizontal: 12,
      justifyContent: "center",
      borderRadius: 22,
      backgroundColor: "#FFFFFF",
      borderColor: adminColors.line,
    },
    filterTabActive: {
      backgroundColor: adminColors.primary,
      borderColor: adminColors.primary,
      shadowOpacity: 0,
      elevation: 0,
    },
    filterText: { fontSize: 12 },
    filterTabText: { fontSize: 12 },
    filterLabel: { fontSize: 11, textTransform: "none", letterSpacing: 0 },
    filtersContainer: { gap: 8 },
    filterGroup: { gap: 4 },
    chip: {
      minHeight: 44,
      justifyContent: "center",
      borderRadius: 22,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderColor: adminColors.line,
    },
    chipActive: {
      backgroundColor: adminColors.primary,
      borderColor: adminColors.primary,
    },
    chipText: { fontSize: 12 },
    statsContainer: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
    statsRow: {
      marginHorizontal: 0,
      marginBottom: 0,
      padding: 10,
      borderRadius: 16,
      borderWidth: 0,
      backgroundColor: "#FFFFFF",
    },
    statCard: {
      minWidth: 0,
      padding: 10,
      borderRadius: 16,
      backgroundColor: "#FFFFFF",
    },
    statIcon: { fontSize: 18, marginBottom: 2 },
    statNumber: { fontSize: 20 },
    statValue: { fontSize: 20, color: adminColors.ink },
    statLabel: { fontSize: 11 },
    userAvatar: { width: 40, height: 40, borderRadius: 14 },
    userAvatarText: { fontSize: 18 },
    avatar: { width: 40, height: 40, borderRadius: 14, borderWidth: 0 },
    avatarText: { fontSize: 18 },
    userName: { fontSize: 15, color: adminColors.ink },
    userHeader: { marginBottom: 10 },
    userEmail: { fontSize: 12, flexShrink: 1 },
    userInfo: { minWidth: 0 },
    userDetails: { minWidth: 0 },
    userActions: { paddingTop: 10 },
    actionButton: {
      minHeight: 44,
      justifyContent: "center",
      borderWidth: 1,
      borderColor: adminColors.line,
      backgroundColor: adminColors.soft,
    },
    deleteButton: {
      minHeight: 44,
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "#F6DCD6",
      backgroundColor: "#FFF4F1",
    },
    deleteButtonText: { color: adminColors.danger },
    bookingHeader: { marginBottom: 10 },
    bookingInfo: { marginBottom: 10 },
    bookingTourName: { fontSize: 16, lineHeight: 22 },
    tourName: { fontSize: 16, lineHeight: 22 },
    hotelName: { fontSize: 16, lineHeight: 22 },
    hotelAddress: { fontSize: 12, lineHeight: 18 },
    hotelCity: { fontSize: 12 },
    hotelMeta: { flexWrap: "wrap", gap: 6 },
    cardHeader: { marginBottom: 10 },
    ratingSection: { marginBottom: 10, flexWrap: "wrap", gap: 8 },
    commentBox: { padding: 12, marginBottom: 10, backgroundColor: "#F3F9F5" },
    commentText: { fontSize: 14, lineHeight: 21 },
    infoRow: { marginBottom: 8 },
    infoValue: { fontSize: 14 },
    infoIcon: { fontSize: 16, marginRight: 8 },
    divider: { marginVertical: 10 },
    priceRow: { marginBottom: 10, flexWrap: "wrap", gap: 8 },
    priceValue: { fontSize: 18, color: adminColors.primary },
    detailButton: {
      minHeight: 44,
      justifyContent: "center",
      paddingVertical: 10,
      backgroundColor: adminColors.soft,
    },
    approveButton: {
      minHeight: 44,
      justifyContent: "center",
      paddingVertical: 10,
      backgroundColor: adminColors.primary,
    },
    rejectButton: {
      minHeight: 44,
      justifyContent: "center",
      paddingVertical: 10,
      backgroundColor: adminColors.danger,
    },
    pagination: {
      marginHorizontal: 16,
      marginTop: 12,
      marginBottom: 12,
      padding: 10,
      borderRadius: 16,
      borderColor: adminColors.line,
      shadowOpacity: 0,
      elevation: 0,
    },
    pageButton: {
      minHeight: 44,
      minWidth: 44,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 12,
    },
    pageBtn: {
      minHeight: 44,
      minWidth: 44,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 12,
    },
    pageInfo: { fontSize: 12 },
    pageNumber: { fontSize: 18 },
    pageTotal: { fontSize: 13 },
    emptyContainer: { paddingVertical: 32 },
    emptyState: { paddingVertical: 32 },
    emptyIcon: { fontSize: 36, marginBottom: 10 },
    modalContent: {
      width: "100%",
      maxWidth: 620,
      maxHeight: "90%",
      alignSelf: "center",
      borderRadius: 22,
      padding: 16,
      flexShrink: 1,
    },
    modalTitle: { fontSize: 18, lineHeight: 25, marginBottom: 12 },
    modalHeader: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 12 },
    modalBody: { paddingHorizontal: 0, paddingVertical: 8 },
    modalSection: { paddingHorizontal: 0, marginBottom: 14 },
    modalActions: { gap: 10, marginTop: 12 },
    modalButton: { minHeight: 44, padding: 12 },
    modalCancelButton: { minHeight: 44, paddingVertical: 12 },
    modalConfirmButton: { minHeight: 44, paddingVertical: 12 },
    formContainer: { maxHeight: undefined, flexShrink: 1 },
    formLabel: { fontSize: 13, marginTop: 10, marginBottom: 6 },
    formInput: {
      minHeight: 44,
      borderRadius: 12,
      borderColor: adminColors.line,
      fontSize: 14,
      color: adminColors.ink,
    },
    input: {
      minHeight: 44,
      borderRadius: 12,
      borderColor: adminColors.line,
      fontSize: 14,
    },
    confirmModalContent: {
      padding: 20,
      maxWidth: 420,
      maxHeight: "90%",
      borderRadius: 22,
    },
    confirmModalIcon: { fontSize: 28 },
    confirmIconCircle: { width: 48, height: 48, borderRadius: 24 },
    confirmModalTitle: { fontSize: 18 },
    confirmModalMessage: { fontSize: 14, lineHeight: 21, marginBottom: 16 },
  };
  const result: Record<string, object> = { ...legacy };
  for (const [key, value] of Object.entries(overrides))
    if (key in result) result[key] = { ...result[key], ...value };
  for (const key of [
    "userCard",
    "bookingCard",
    "hotelCard",
    "serviceCard",
    "reviewCard",
  ])
    if (key in result)
      result[key] = {
        ...result[key],
        ...adminShadow,
        borderRadius: 20,
        padding: 14,
        borderWidth: 0,
        borderLeftWidth: 0,
        marginHorizontal: insetList ? 0 : 16,
        marginTop: 10,
        marginBottom: insetList ? 0 : undefined,
      };
  return StyleSheet.create(result as T);
}

const u = StyleSheet.create({
  safe: { flex: 1, backgroundColor: adminColors.canvas },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 170,
    overflow: "hidden",
  },
  header: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "rgba(242,250,247,0.85)",
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  pressed: { opacity: 0.65 },
  title: {
    fontSize: 19,
    fontWeight: "700",
    color: adminColors.ink,
    letterSpacing: -0.4,
  },
  caption: { fontSize: 11, color: adminColors.muted, lineHeight: 16 },
  count: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: adminColors.soft,
  },
  countText: {
    color: adminColors.primary,
    fontSize: 12,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  body: {
    width: "100%",
    maxWidth: 1000,
    alignSelf: "center",
    paddingTop: 4,
    paddingBottom: 24,
  },
  loading: {
    minHeight: 240,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
});
