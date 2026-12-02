import AdminTourPreview from "../../components/admin/AdminTourPreview";
import {
  AdminPage,
  AdminLoading,
  AdminModalFrame,
  AdminGlyph,
  AdminModalTitle,
  createAdminListStyles,
} from "../../components/admin/AdminMobileUi";
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  TextInput,
  Platform,
  Modal,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import api from "../../services/api";

interface Booking {
  id: string;
  userId: {
    id: string;
    name: string;
    email: string;
  };
  tourId: {
    id: string;
    name: string;
    destination: string;
    images?: string[];
  };
  hotelId?: {
    id: string;
    name: string;
  };
  numberOfPeople: number;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  paymentStatus: "unpaid" | "paid" | "refunded";
  createdAt: string;
}

type StatusFilter = "all" | "pending" | "confirmed" | "cancelled" | "completed";

export default function AdminBookingsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    bookingId?: string;
    status?: string;
  }>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    if (
      ["all", "pending", "confirmed", "cancelled", "completed"].includes(
        params.status || "",
      )
    )
      setStatusFilter(params.status as StatusFilter);
  }, [params.status]);

  useEffect(() => {
    if (!params.bookingId) return;
    let active = true;
    // Fetch by ID so links from departures work even outside the first list page.
    api
      .get(`/bookings/${params.bookingId}`)
      .then(({ data }) => {
        if (active) {
          setSelectedBooking(data);
          setShowDetailModal(true);
        }
      })
      .catch(() => {
        if (active) Alert.alert("Lỗi", "Không thể tải đơn đặt tour được chọn.");
      });
    return () => {
      active = false;
    };
  }, [params.bookingId]);

  useEffect(() => {
    loadBookings();
  }, []);

  useEffect(() => {
    filterBookings();
  }, [bookings, searchQuery, statusFilter]);

  const loadBookings = async () => {
    try {
      setIsLoading(true);
      const response = await api.get("/bookings", {
        params: {
          sortBy: "createdAt:desc",
          limit: 100,
        },
      });
      setBookings(response.data.results);
    } catch (error) {
      console.error("Error loading bookings:", error);
      Alert.alert("Lỗi", "Không thể tải danh sách đặt tour");
    } finally {
      setIsLoading(false);
    }
  };

  const filterBookings = () => {
    let filtered = bookings;

    if (searchQuery) {
      filtered = filtered.filter(
        (booking) =>
          booking.userId.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          booking.userId.email
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          booking.tourId.name.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((booking) => booking.status === statusFilter);
    }

    setFilteredBookings(filtered);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadBookings();
    setRefreshing(false);
  }, []);

  const handleUpdateBookingStatus = async (
    bookingId: string,
    newStatus: "pending" | "confirmed" | "cancelled" | "completed",
  ) => {
    try {
      if (newStatus === "confirmed") {
        await api.patch(`/bookings/${bookingId}/confirm`);
      } else if (newStatus === "cancelled") {
        await api.patch(`/bookings/${bookingId}/cancel`);
      } else {
        await api.patch(`/bookings/${bookingId}`, { status: newStatus });
      }

      Alert.alert("Thành công", "Đã cập nhật trạng thái đặt tour");
      setShowDetailModal(false);
      loadBookings();
    } catch (error) {
      Alert.alert("Lỗi", "Không thể cập nhật trạng thái");
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "#FF9500",
      confirmed: "#4CAF50",
      cancelled: "#FF3B30",
      completed: "#00846B",
    };
    return colors[status] || "#8E8E93";
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "Chờ xử lý",
      confirmed: "Đã xác nhận",
      cancelled: "Đã hủy",
      completed: "Hoàn thành",
    };
    return labels[status] || status;
  };

  const getPaymentStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      unpaid: "#FF9500",
      paid: "#4CAF50",
      refunded: "#8E8E93",
    };
    return colors[status] || "#8E8E93";
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString || Number.isNaN(new Date(dateString).getTime())) return "—";
    return new Date(dateString).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  return (
    <AdminPage
      title="Đơn đặt tour"
      count={bookings.length}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {/* Modern Header */}

      {/* Search & Stats */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <AdminGlyph name="search-outline" />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm đặt tour..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#70877D"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setSearchQuery("")}
            >
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{bookings.length}</Text>
            <Text style={styles.statLabel}>Tổng</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: "#FF9500" }]}>
              {bookings.filter((b) => b.status === "pending").length}
            </Text>
            <Text style={styles.statLabel}>Chờ xử lý</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: "#4CAF50" }]}>
              {bookings.filter((b) => b.status === "confirmed").length}
            </Text>
            <Text style={styles.statLabel}>Xác nhận</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: "#00846B" }]}>
              {bookings.filter((b) => b.status === "completed").length}
            </Text>
            <Text style={styles.statLabel}>Hoàn thành</Text>
          </View>
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterContainer, { flexGrow: 0, flexShrink: 0 }]}
        contentContainerStyle={styles.filterContent}
      >
        {(
          [
            "all",
            "pending",
            "confirmed",
            "cancelled",
            "completed",
          ] as StatusFilter[]
        ).map((status) => (
          <TouchableOpacity
            accessibilityRole="button"
            key={status}
            style={[
              styles.filterTab,
              statusFilter === status && styles.filterTabActive,
            ]}
            onPress={() => setStatusFilter(status)}
          >
            <Text
              style={[
                styles.filterText,
                statusFilter === status && styles.filterTextActive,
              ]}
            >
              {status === "all" ? "Tất cả" : getStatusLabel(status)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {isLoading && <AdminLoading />}
      <View style={[styles.content, isLoading && { display: "none" }]}>
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => (
            <TouchableOpacity
              accessibilityRole="button"
              key={booking.id}
              style={styles.bookingCard}
              onPress={() => {
                setSelectedBooking(booking);
                setShowDetailModal(true);
              }}
            >
              <View style={styles.bookingHeader}>
                <View style={styles.bookingIdRow}>
                  <Text style={styles.bookingId}>
                    #{booking.id.slice(-6).toUpperCase()}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(booking.status) },
                    ]}
                  >
                    <Text style={styles.statusBadgeText}>
                      {getStatusLabel(booking.status)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.bookingInfo}>
                <AdminTourPreview tour={booking.tourId} />
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <Text
                    style={[styles.customerName, { flex: 1, marginBottom: 0 }]}
                  >
                    <AdminGlyph name="person-outline" size={14} />
                    {booking.userId?.name || "Khách hàng đã xóa"}
                  </Text>
                  <Text style={styles.detailText}>
                    {booking.numberOfPeople} khách
                  </Text>
                </View>
                <View style={styles.dateRow}>
                  <Text style={styles.detailText}>
                    {formatDate(booking.startDate)} –{" "}
                    {formatDate(booking.endDate)}
                  </Text>
                </View>
                {booking.hotelId && (
                  <Text style={styles.hotelName}>
                    <AdminGlyph name="bed-outline" size={14} />
                    {booking.hotelId.name}
                  </Text>
                )}
              </View>

              <View style={styles.bookingFooter}>
                <View style={styles.priceContainer}>
                  <Text style={styles.priceLabel}>Tổng tiền:</Text>
                  <Text style={styles.priceValue}>
                    {formatCurrency(booking.totalPrice)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.paymentBadge,
                    {
                      backgroundColor: getPaymentStatusColor(
                        booking.paymentStatus,
                      ),
                    },
                  ]}
                >
                  <Text style={styles.paymentBadgeText}>
                    {booking.paymentStatus === "paid"
                      ? "Đã thanh toán"
                      : booking.paymentStatus === "unpaid"
                        ? "Chưa thanh toán"
                        : "Hoàn tiền"}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <AdminGlyph name="receipt-outline" size={32} />
            <Text style={styles.emptyText}>Không tìm thấy đặt tour</Text>
          </View>
        )}

        <View style={{ height: 20 }} />
      </View>

      {/* Detail Modal */}
      <Modal visible={showDetailModal} transparent animationType="slide">
        <AdminModalFrame style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {selectedBooking && (
                <>
                  <AdminModalTitle
                    title="Chi tiết đặt tour"
                    onClose={() => setShowDetailModal(false)}
                  />

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>
                      Thông tin khách hàng
                    </Text>
                    <Text style={styles.modalText}>
                      Tên: {selectedBooking.userId.name}
                    </Text>
                    <Text style={styles.modalText}>
                      Email: {selectedBooking.userId.email}
                    </Text>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Thông tin tour</Text>
                    <Text style={styles.modalText}>
                      Tour: {selectedBooking.tourId.name}
                    </Text>
                    <Text style={styles.modalText}>
                      Điểm đến: {selectedBooking.tourId.destination}
                    </Text>
                    <Text style={styles.modalText}>
                      Số người: {selectedBooking.numberOfPeople}
                    </Text>
                    <Text style={styles.modalText}>
                      Bắt đầu: {formatDate(selectedBooking.startDate)}
                    </Text>
                    <Text style={styles.modalText}>
                      Kết thúc: {formatDate(selectedBooking.endDate)}
                    </Text>
                    {selectedBooking.hotelId && (
                      <Text style={styles.modalText}>
                        Khách sạn: {selectedBooking.hotelId.name}
                      </Text>
                    )}
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Thanh toán</Text>
                    <Text style={styles.modalText}>
                      Tổng tiền: {formatCurrency(selectedBooking.totalPrice)}
                    </Text>
                    <Text style={styles.modalText}>
                      Trạng thái thanh toán:{" "}
                      {selectedBooking.paymentStatus === "paid"
                        ? "Đã thanh toán"
                        : selectedBooking.paymentStatus === "unpaid"
                          ? "Chưa thanh toán"
                          : "Hoàn tiền"}
                    </Text>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>
                      Cập nhật trạng thái
                    </Text>
                    <View style={styles.statusButtons}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={[
                          styles.statusButton,
                          { backgroundColor: "#4CAF50" },
                        ]}
                        onPress={() =>
                          handleUpdateBookingStatus(
                            selectedBooking.id,
                            "confirmed",
                          )
                        }
                      >
                        <Text style={styles.statusButtonText}>✓ Xác nhận</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={[
                          styles.statusButton,
                          { backgroundColor: "#00846B" },
                        ]}
                        onPress={() =>
                          handleUpdateBookingStatus(
                            selectedBooking.id,
                            "completed",
                          )
                        }
                      >
                        <Text style={styles.statusButtonText}>
                          ✓ Hoàn thành
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={[
                          styles.statusButton,
                          { backgroundColor: "#FF3B30" },
                        ]}
                        onPress={() =>
                          handleUpdateBookingStatus(
                            selectedBooking.id,
                            "cancelled",
                          )
                        }
                      >
                        <Text style={styles.statusButtonText}>✕ Hủy</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              )}
            </ScrollView>

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.modalCloseButton}
              onPress={() => setShowDetailModal(false)}
            >
              <Text style={styles.modalCloseButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </AdminModalFrame>
      </Modal>
    </AdminPage>
  );
}

const styles = createAdminListStyles({
  searchContainer: {
    backgroundColor: "transparent",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2EEE7",
    shadowColor: "#00846B",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 14,
    color: "#103B37",
    fontWeight: "500",
  },
  clearIcon: {
    fontSize: 18,
    color: "#70877D",
    padding: 6,
    fontWeight: "bold",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#F4FAF6",
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2EEE7",
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#00846B",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: "#607970",
    fontWeight: "600",
  },
  filterContainer: {
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  filterContent: {
    gap: 10,
    alignItems: "center",
  },
  filterTab: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2EEE7",
  },
  filterTabActive: {
    backgroundColor: "#00846B",
    shadowColor: "#00846B",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  filterText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#607970",
  },
  filterTextActive: {
    color: "#fff",
  },
  content: {
    flex: 1,
  },
  bookingCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 20,
    padding: 20,
    shadowColor: "#00846B",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: "#00846B",
    borderWidth: 1,
    borderColor: "#E2EEE7",
  },
  bookingHeader: {
    marginBottom: 14,
  },
  bookingIdRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  bookingId: {
    fontSize: 13,
    fontWeight: "700",
    color: "#607970",
    letterSpacing: 0.5,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#fff",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  bookingInfo: {
    marginBottom: 14,
  },

  customerName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#607970",
    marginBottom: 8,
  },

  detailText: {
    fontSize: 13,
    color: "#607970",
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  hotelName: {
    fontSize: 13,
    color: "#00846B",
    marginTop: 6,
  },
  bookingFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  priceContainer: {
    flex: 1,
  },
  priceLabel: {
    fontSize: 12,
    color: "#607970",
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  paymentBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#fff",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
    opacity: 0.3,
  },
  emptyText: {
    fontSize: 16,
    color: "#70877D",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingBottom: 20,
    maxHeight: "85%",
  },

  modalSection: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#103B37",
    marginBottom: 10,
  },
  modalText: {
    fontSize: 14,
    color: "#607970",
    marginBottom: 6,
  },
  statusButtons: {
    flexDirection: "row",
    gap: 8,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  statusButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
  },
  modalCloseButton: {
    backgroundColor: "#00846B",
    marginHorizontal: 24,
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  modalCloseButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
