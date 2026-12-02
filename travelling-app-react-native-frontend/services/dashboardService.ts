import api from "./api";

export type DashboardPeriod = "30" | "90" | "all";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type DashboardBooking = {
  id: string;
  customer: string;
  email: string;
  tour: string;
  destination: string;
  startDate: string;
  numberOfPeople: number;
  totalPrice: number;
  status: BookingStatus;
  paymentStatus: string;
};
export type DashboardData = {
  period: DashboardPeriod;
  updatedAt: string;
  since: string | null;
  summary: {
    bookings: number;
    booked: number;
    paid: number;
    travelers: number;
  };
  catalog: {
    users: number;
    tours: number;
    hotels: number;
    services: number;
    reviews: number;
    rating: number;
  };
  statuses: { status: BookingStatus; count: number }[];
  monthly: { key: string; label: string; booked: number; paid: number }[];
  bookingTrend?: { key: string; label: string; count: number }[];
  trendScope?: string;
  popular: {
    id: string;
    name: string;
    destination: string;
    image?: string;
    bookings: number;
    travelers: number;
  }[];
  recent: DashboardBooking[];
  upcoming: DashboardBooking[];
  pendingAllTime: number;
};
export const getDashboard = async (
  period: DashboardPeriod,
  signal?: AbortSignal,
): Promise<DashboardData> => {
  const { data } = await api.get<DashboardData>("/admin/dashboard", {
    params: { period },
    signal,
    timeout: 20000,
  });
  return data;
};
