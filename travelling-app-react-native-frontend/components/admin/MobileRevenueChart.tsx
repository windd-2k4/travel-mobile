import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { DashboardData } from "../../services/dashboardService";
import { colors as C } from "./dashboardStyles";
import { compactMoney, money } from "./DashboardCharts";

export default function MobileRevenueChart({
  months,
}: {
  months: DashboardData["monthly"];
}) {
  const max = Math.max(
    1,
    ...months.map((month) => Math.max(month.booked, month.paid))
  );
  return (
    <View style={s.chart}>
      <View style={s.legend}>
        <View style={[s.dot, { backgroundColor: "#CBD9D5" }]} />
        <Text style={s.caption}>Giá trị tour</Text>
        <View style={[s.dot, { backgroundColor: C.teal }]} />
        <Text style={s.caption}>Đã thanh toán</Text>
      </View>
      {months.map((month) => (
        <View
          key={month.key}
          accessible
          accessibilityLabel={`Tháng ${month.key}, giá trị đặt tour ${money(
            month.booked
          )}, đã thanh toán ${money(month.paid)}`}
          style={s.month}
        >
          <View style={s.heading}>
            <Text style={s.monthLabel}>
              {month.key.split("-").reverse().join("/")}
            </Text>
            <Text style={s.amount}>{compactMoney(month.paid)}</Text>
          </View>
          <View style={s.track}>
            <View
              style={[
                s.bar,
                {
                  width: `${(month.booked / max) * 100}%`,
                  backgroundColor: "#CBD9D5",
                },
              ]}
            />
            <View
              style={[
                s.bar,
                {
                  position: "absolute",
                  width: `${(month.paid / max) * 100}%`,
                  backgroundColor: C.teal,
                },
              ]}
            />
          </View>
          <Text style={s.caption}>Giá trị tour: {money(month.booked)}</Text>
        </View>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  chart: { gap: 16, marginBottom: 20 },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  dot: { width: 9, height: 9, borderRadius: 4 },
  caption: { fontSize: 12, lineHeight: 19, color: C.muted },
  month: { gap: 6 },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  monthLabel: { fontSize: 13, lineHeight: 20, color: C.muted },
  amount: {
    fontSize: 15,
    fontWeight: "600",
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 6,
    backgroundColor: "#F0F4F2",
    borderRadius: 4,
    overflow: "hidden",
  },
  bar: { height: 6, borderRadius: 4 },
});
