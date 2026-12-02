import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import axios from "axios";
import { getCurrentUser } from "../../services/authService";
import {
  DashboardData,
  DashboardPeriod,
  getDashboard,
} from "../../services/dashboardService";

export function useAdminDashboard(period: DashboardPeriod) {
  const router = useRouter();
  const request = useRef<AbortController | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(
    async (refresh = false) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setLoading(!refresh);
      setRefreshing(refresh);
      setError("");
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
        if (!controller.signal.aborted && !axios.isCancel(cause))
          setError("Chưa tải được dữ liệu. Vui lòng thử lại.");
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
  return { data, loading, refreshing, error, load };
}
