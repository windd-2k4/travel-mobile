import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DashboardData, BookingStatus } from "../../services/dashboardService";
import { colors as C } from "./dashboardStyles";

export const money = (value: number) => `${value.toLocaleString("vi-VN")} đ`;
export const compactMoney = (value: number) =>
  value >= 1000000000
    ? `${(value / 1000000000).toLocaleString("vi-VN", {
        maximumFractionDigits: 1,
      })} tỷ đ`
    : value >= 1000000
    ? `${(value / 1000000).toLocaleString("vi-VN", {
        maximumFractionDigits: 1,
      })} tr đ`
    : money(value);
export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
export const statusLabels: Record<BookingStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
export const statusColors: Record<
  BookingStatus,
  { text: string; background: string; bar: string }
> = {
  pending: { text: "#8C601B", background: "#FCF2DA", bar: "#D9B360" },
  confirmed: { text: "#096C62", background: "#E6F3EE", bar: "#168C7C" },
  completed: { text: "#385C85", background: "#ECF2F9", bar: "#6788AB" },
  cancelled: { text: "#A44C4C", background: "#FBECEC", bar: "#C88686" },
};
export function RevenueChart({ months }: { months: DashboardData["monthly"] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const max = Math.max(
    ...months.map((month) => month.booked),
    ...months.map((month) => month.paid),
    1
  );
  const selectedMonth = months.find((month) => month.key === selected);
  const axis = (value: number) =>
    value >= 1000000
      ? `${(value / 1000000).toLocaleString("vi-VN", {
          maximumFractionDigits: 1,
        })} tr`
      : Math.round(value).toLocaleString("vi-VN");
  const empty = months.every((month) => !month.booked && !month.paid);
  return (
    <View>
      <View style={cs.legend}>
        {[
          { label: "Giá trị đặt tour", color: "#DCE7E6" },
          { label: "Đã thanh toán", color: C.teal },
        ].map((item) => (
          <View key={item.label} style={cs.legendItem}>
            <View style={[cs.dot, { backgroundColor: item.color }]} />
            <Text style={cs.label}>{item.label}</Text>
          </View>
        ))}
      </View>
      <View style={cs.chart}>
        <View style={cs.axis}>
          <Text style={cs.axisLabel}>{empty ? "VND" : axis(max)}</Text>
          <Text style={cs.axisLabel}>{empty ? "—" : axis(max / 2)}</Text>
          <Text style={cs.axisLabel}>0</Text>
        </View>
        <View style={cs.plot}>
          <View pointerEvents="none" style={cs.grid}>
            {[0, 1, 2].map((line) => (
              <View key={line} style={cs.gridline} />
            ))}
          </View>
          {months.map((month) => (
            <Pressable
              key={month.key}
              accessibilityRole="button"
              accessibilityLabel={`${month.key}: giá trị đặt tour ${money(
                month.booked
              )}, đã thanh toán ${money(month.paid)}`}
              onPress={() =>
                setSelected(selected === month.key ? null : month.key)
              }
              style={({ pressed }) => [
                cs.column,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <View style={cs.bars}>
                <View
                  style={[
                    cs.bar,
                    {
                      backgroundColor: "#DCE7E6",
                      height: `${(month.booked / max) * 100}%`,
                    },
                  ]}
                />
                <View
                  style={[
                    cs.bar,
                    {
                      backgroundColor: C.teal,
                      height: `${(month.paid / max) * 100}%`,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  cs.month,
                  selected === month.key && {
                    color: C.teal,
                    fontWeight: "700",
                  },
                ]}
              >
                {month.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Text accessibilityLiveRegion="polite" style={cs.selection}>
        {selectedMonth
          ? `${selectedMonth.key} · Đặt tour ${money(
              selectedMonth.booked
            )} · Đã thanh toán ${money(selectedMonth.paid)}`
          : empty
          ? "Chưa có giá trị đặt tour trong thời gian này."
          : "Chọn một tháng để xem số tiền chi tiết."}
      </Text>
    </View>
  );
}
export function StatusChart({
  statuses,
  total,
}: {
  statuses: DashboardData["statuses"];
  total: number;
}) {
  return (
    <View style={{ flex: 1 }}>
      <View style={cs.statusTotal}>
        <Text style={cs.total}>{total}</Text>
        <Text style={cs.label}>đơn đặt tour</Text>
      </View>
      <View accessibilityLabel={`${total} đơn đặt tour`} style={cs.statusTrack}>
        {statuses.map(
          (item) =>
            !!item.count && (
              <View
                key={item.status}
                style={{
                  flex: item.count,
                  height: 12,
                  backgroundColor: statusColors[item.status].bar,
                }}
              />
            )
        )}
      </View>
      {statuses.map((item) => (
        <View key={item.status} style={cs.statusRow}>
          <View
            style={[cs.dot, { backgroundColor: statusColors[item.status].bar }]}
          />
          <Text style={[cs.label, { flex: 1 }]}>
            {statusLabels[item.status]}
          </Text>
          <Text style={cs.count}>{item.count}</Text>
          <Text style={cs.percent}>
            {total ? Math.round((item.count / total) * 100) : 0}%
          </Text>
        </View>
      ))}
      {!total && (
        <Text style={cs.selection}>Chưa có đơn trong thời gian đã chọn.</Text>
      )}
    </View>
  );
}
const cs = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 18, marginBottom: 20 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 3 },
  label: { fontSize: 11, color: C.muted, lineHeight: 18 },
  chart: { height: 178, flexDirection: "row", gap: 10 },
  axis: { width: 45, height: 150, justifyContent: "space-between" },
  axisLabel: { color: C.muted, fontSize: 9 },
  plot: { flex: 1, flexDirection: "row", gap: 8 },
  grid: {
    ...StyleSheet.absoluteFillObject,
    height: 150,
    justifyContent: "space-between",
  },
  gridline: { borderBottomWidth: 1, borderColor: "#EDF1F4", width: "100%" },
  column: { flex: 1, minHeight: 44 },
  bars: {
    height: 150,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 4,
  },
  bar: {
    width: "28%",
    maxWidth: 23,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  month: { textAlign: "center", fontSize: 10, color: C.muted, marginTop: 10 },
  selection: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 17,
    minHeight: 20,
    marginTop: 14,
  },
  statusTotal: {
    flexDirection: "row",
    gap: 10,
    alignItems: "baseline",
    marginTop: 24,
  },
  total: {
    fontSize: 38,
    color: C.ink,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  statusTrack: {
    flexDirection: "row",
    backgroundColor: "#EEF2F4",
    height: 12,
    borderRadius: 4,
    overflow: "hidden",
    gap: 3,
    marginTop: 18,
    marginBottom: 22,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingVertical: 10,
  },
  count: {
    color: C.ink,
    fontSize: 12,
    fontWeight: "600",
    width: 28,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  percent: { color: C.muted, fontSize: 11, width: 40, textAlign: "right" },
});
