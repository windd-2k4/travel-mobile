import React, { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { adminColors as C } from "./AdminMobileUi";

type Tour = { name?: string; destination?: string; images?: string[] | null };
function TourPhoto({ urls, name }: { urls: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const uri = urls[index];
  return (
    <View style={s.photo}>
      {uri ? (
        <>
          {loading && <ActivityIndicator color={C.primary} size="small" />}
          <Image
            key={uri}
            source={{ uri }}
            accessibilityLabel={"Ảnh tour " + name}
            resizeMode="cover"
            style={s.image}
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(true);
              setIndex((value) => value + 1);
            }}
          />
        </>
      ) : (
        <View
          accessible
          accessibilityLabel={"Tour " + name + " chưa có ảnh khả dụng"}
          style={s.fallback}
        >
          <Ionicons name="image-outline" size={23} color={C.primary} />
          <Text style={s.fallbackText}>Chưa có ảnh</Text>
        </View>
      )}
    </View>
  );
}
export default function AdminTourPreview({
  tour,
  fallbackName = "Tour đã xóa",
  showDestination = true,
}: {
  tour?: Tour | string | null;
  fallbackName?: string;
  showDestination?: boolean;
}) {
  const info = tour && typeof tour === "object" ? tour : null;
  const name = info?.name || fallbackName;
  const urls = Array.isArray(info?.images)
    ? info.images
        .filter(
          (url): url is string =>
            typeof url === "string" && /^https?:\/\//i.test(url.trim()),
        )
        .map((url) => url.trim())
    : [];
  return (
    <View style={s.row}>
      <TourPhoto key={urls.join("|")} urls={urls} name={name} />
      <View style={s.info}>
        <Text style={s.name} numberOfLines={2}>
          {name}
        </Text>
        {showDestination && !!info?.destination && (
          <View style={s.destination}>
            <Ionicons name="location-outline" size={12} color={C.muted} />
            <Text style={s.destinationText} numberOfLines={1}>
              {info.destination}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 10,
  },
  photo: {
    width: 64,
    height: 64,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: C.soft,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  image: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  fallback: { alignItems: "center", justifyContent: "center", gap: 3 },
  fallbackText: { fontSize: 8, color: C.muted },
  info: { flex: 1, minWidth: 0, gap: 5 },
  name: { fontSize: 15, fontWeight: "700", color: C.ink, lineHeight: 21 },
  destination: { flexDirection: "row", alignItems: "center", gap: 3 },
  destinationText: { fontSize: 11, color: C.muted, flexShrink: 1 },
});
