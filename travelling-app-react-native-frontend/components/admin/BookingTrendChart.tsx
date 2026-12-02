import React, { useId, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
  Line,
} from "react-native-svg";
import { DashboardData } from "../../services/dashboardService";

/** The line connects actual daily counts; no invented or smoothed values. */
export default function BookingTrendChart({ data }: { data: DashboardData }) {
  const points = data.bookingTrend || [];
  const gradient = `booking-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [selected, setSelected] = useState(Math.max(0, points.length - 1));
  if (!points.length) return null;
  const index = Math.min(selected, points.length - 1);
  const total = points.reduce((sum, point) => sum + point.count, 0);
  const maximum = Math.max(
    2,
    Math.ceil(Math.max(...points.map((point) => point.count)) / 2) * 2,
  );
  const top = 12,
    bottom = 120,
    left = 26,
    right = 310;
  const x = (i: number) =>
    left + (i * (right - left)) / Math.max(1, points.length - 1);
  const y = (count: number) => bottom - (count / maximum) * (bottom - top);
  const line = points
    .map((point, i) => `${i ? "L" : "M"}${x(i)},${y(point.count)}`)
    .join(" ");
  const labels = [
    ...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]),
  ];
  return (
    <View style={s.section}>
      <View style={s.heading}>
        <Ionicons name="stats-chart" size={21} color="#009878" />
        <Text accessibilityRole="header" style={s.title}>
          Hiệu suất đặt tour
        </Text>
      </View>
      <View style={s.card}>
        <View style={s.summary}>
          <View>
            <Text style={s.total}>{total} đơn</Text>
            <Text style={s.caption}>Tổng đơn trong biểu đồ</Text>
          </View>
          <View style={s.chip}>
            <Text style={s.chipText}>
              {data.period === "all" ? "6 tháng" : `${data.period} ngày`}
            </Text>
          </View>
        </View>
        <View
          accessible
          accessibilityLabel={`Biểu đồ có ${total} đơn. ${data.trendScope}. ${points[index].label}: ${points[index].count} đơn.`}
        >
          <Svg
            width="100%"
            height={148}
            viewBox="0 0 324 145"
            accessible={false}
            aria-hidden={true}
          >
            <Defs>
              <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#10B990" stopOpacity={0.36} />
                <Stop offset="1" stopColor="#10B990" stopOpacity={0.03} />
              </LinearGradient>
            </Defs>
            {[0, 0.5, 1].map((fraction) => (
              <Line
                key={fraction}
                x1={left}
                x2={right}
                y1={y(maximum * fraction)}
                y2={y(maximum * fraction)}
                stroke="#E6F0EC"
                strokeWidth={1}
              />
            ))}
            <Path
              d={`${line} L${right},${bottom} L${left},${bottom} Z`}
              fill={`url(#${gradient})`}
            />
            <Path
              d={line}
              stroke="#00A783"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            />
            <Line
              x1={x(index)}
              x2={x(index)}
              y1={top}
              y2={bottom}
              stroke="#83CDBA"
              strokeDasharray="3 4"
            />
            {points.map((point, i) => (
              <Circle
                key={point.key}
                cx={x(i)}
                cy={y(point.count)}
                r={9}
                fill="transparent"
                onPress={() => setSelected(i)}
              />
            ))}
            <Circle
              cx={x(index)}
              cy={y(points[index].count)}
              r={4}
              fill="white"
              stroke="#00856A"
              strokeWidth={2.5}
            />
          </Svg>
          <View pointerEvents="none" style={s.axis}>
            <Text style={s.axisText}>{maximum}</Text>
            <Text style={s.axisText}>{maximum / 2}</Text>
            <Text style={s.axisText}>0</Text>
          </View>
          <View style={s.labels}>
            {labels.map((i) => (
              <Text key={i} style={s.axisText}>
                {points[i].label}
              </Text>
            ))}
          </View>
        </View>
        <View style={s.selection}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xem mốc trước"
            disabled={!index}
            onPress={() => setSelected(index - 1)}
            style={({ pressed }) => [
              s.arrow,
              { opacity: !index ? 0.3 : pressed ? 0.6 : 1 },
            ]}
          >
            <Ionicons name="chevron-back" size={17} color="#007D65" />
          </Pressable>
          <Text accessibilityLiveRegion="polite" style={s.selectedText}>
            {points[index].label} · {points[index].count} đơn
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xem mốc tiếp theo"
            disabled={index === points.length - 1}
            onPress={() => setSelected(index + 1)}
            style={({ pressed }) => [
              s.arrow,
              {
                opacity: index === points.length - 1 ? 0.3 : pressed ? 0.6 : 1,
              },
            ]}
          >
            <Ionicons name="chevron-forward" size={17} color="#007D65" />
          </Pressable>
        </View>
        <Text style={s.footnote}>{data.trendScope}</Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  section: { gap: 12 },
  heading: { flexDirection: "row", alignItems: "center", gap: 9 },
  title: {
    fontSize: 19,
    fontWeight: "700",
    color: "#103D39",
    letterSpacing: -0.4,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.96)",
    borderRadius: 24,
    padding: 16,
    shadowColor: "#147B70",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.09,
    shadowRadius: 20,
    elevation: 3,
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  total: {
    fontSize: 28,
    fontWeight: "800",
    color: "#123D38",
    fontVariant: ["tabular-nums"],
  },
  caption: { color: "#607974", fontSize: 12, marginTop: 2 },
  chip: {
    backgroundColor: "#E5F7EF",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { color: "#007D65", fontWeight: "600", fontSize: 12 },
  axis: {
    position: "absolute",
    top: 8,
    bottom: 24,
    left: 0,
    justifyContent: "space-between",
  },
  axisText: { fontSize: 10, color: "#728780", fontVariant: ["tabular-nums"] },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginLeft: 24,
    marginTop: -12,
    marginRight: 8,
  },
  selection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  arrow: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  selectedText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#087B63",
    minWidth: 100,
    textAlign: "center",
  },
  footnote: {
    fontSize: 10,
    color: "#728780",
    textAlign: "center",
    lineHeight: 16,
  },
});
