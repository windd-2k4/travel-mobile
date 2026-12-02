import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Tour } from "../../services/tourService";
import { formatDate, formatMoney } from "../../services/formatters";

export const travelColors = {
  primary: "#00846B",
  primaryDark: "#075C4F",
  soft: "#E0F6EC",
  canvas: "#F4FAF7",
  surface: "#FFFFFF",
  ink: "#103B37",
  muted: "#607970",
  line: "#DDEBE4",
  warning: "#E98113",
  danger: "#B42318",
};

export const travelShadow = {
  shadowColor: "#0A6658",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.1,
  shadowRadius: 16,
  elevation: 3,
};

export function TourCard({
  tour,
  favorite,
  compared,
  onPress,
  onFavorite,
  onCompare,
}: {
  tour: Tour;
  favorite?: boolean;
  compared?: boolean;
  onPress: () => void;
  onFavorite?: () => void;
  onCompare?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem tour ${tour.name}`}
      onPress={onPress}
      style={({ pressed }) => [u.card, pressed && u.pressed]}
    >
      <View style={u.imageWrap}>
        {tour.images?.[0] ? (
          <Image source={{ uri: tour.images[0] }} accessibilityLabel={tour.destination} style={u.image} />
        ) : (
          <View style={[u.image, u.imageFallback]}><Ionicons name="image-outline" size={28} color={travelColors.muted} /></View>
        )}
        <View style={u.rating}>
          <Ionicons name="star" size={13} color="#F5A623" />
          <Text style={u.ratingText}>{tour.rating ? `${tour.rating} (${tour.reviewCount})` : "Mới"}</Text>
        </View>
        {onFavorite && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={favorite ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
            onPress={(event) => { event.stopPropagation(); onFavorite(); }}
            hitSlop={8}
            style={u.iconButton}
          >
            <Ionicons name={favorite ? "heart" : "heart-outline"} size={20} color={favorite ? "#D93F63" : travelColors.ink} />
          </Pressable>
        )}
      </View>
      <View style={u.cardBody}>
        <Text style={u.cardTitle} numberOfLines={2}>{tour.name}</Text>
        <View style={u.meta}><Ionicons name="location-outline" size={15} color={travelColors.muted} /><Text style={u.metaText}>{tour.destination}</Text></View>
        <View style={u.meta}><Ionicons name="calendar-outline" size={15} color={travelColors.muted} /><Text style={u.metaText}>{tour.nextDeparture ? `${formatDate(tour.nextDeparture.startDate)} · còn ${tour.nextDeparture.availableSeats} chỗ` : "Chưa có lịch còn chỗ"}</Text></View>
        <View style={u.footer}>
          <View><Text style={u.price}>{formatMoney(tour.pricePerPerson)}</Text><Text style={u.priceUnit}>mỗi người</Text></View>
          {onCompare && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: Boolean(compared) }}
              accessibilityLabel="Chọn tour để so sánh"
              onPress={(event) => { event.stopPropagation(); onCompare(); }}
              style={[u.compare, compared && u.compareActive]}
            >
              <Ionicons name="git-compare-outline" size={16} color={compared ? "white" : travelColors.primary} />
              <Text style={[u.compareText, compared && { color: "white" }]}>So sánh</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export function LoadingCards() {
  return <View style={{ gap: 14 }}>{[0, 1, 2].map((key) => <View key={key} style={u.skeleton}><View style={u.skeletonImage} /><View style={u.skeletonBody}><View style={u.skeletonLine} /><View style={[u.skeletonLine, { width: "64%" }]} /><View style={[u.skeletonLine, { width: "42%" }]} /></View></View>)}</View>;
}

export function StatePanel({ icon, title, message, actionLabel, onAction }: { icon: keyof typeof Ionicons.glyphMap; title: string; message: string; actionLabel?: string; onAction?: () => void }) {
  return <View style={u.state}><View style={u.stateIcon}><Ionicons name={icon} size={30} color={travelColors.primary} /></View><Text style={u.stateTitle}>{title}</Text><Text style={u.stateText}>{message}</Text>{actionLabel && onAction && <Pressable accessibilityRole="button" onPress={onAction} style={u.stateButton}><Text style={u.stateButtonText}>{actionLabel}</Text></Pressable>}</View>;
}

const u = StyleSheet.create({
  card: { backgroundColor: travelColors.surface, borderRadius: 22, overflow: "hidden", borderWidth: 1, borderColor: travelColors.line, ...travelShadow },
  pressed: { opacity: 0.82 }, imageWrap: { height: 174, position: "relative" }, image: { width: "100%", height: "100%" }, imageFallback: { alignItems: "center", justifyContent: "center", backgroundColor: travelColors.soft },
  rating: { position: "absolute", left: 12, top: 12, minHeight: 32, paddingHorizontal: 10, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.94)", flexDirection: "row", alignItems: "center", gap: 4 }, ratingText: { color: travelColors.ink, fontSize: 12, fontWeight: "700" },
  iconButton: { position: "absolute", right: 12, top: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.94)", alignItems: "center", justifyContent: "center" },
  cardBody: { padding: 16, gap: 9 }, cardTitle: { color: travelColors.ink, fontSize: 18, lineHeight: 24, fontWeight: "800" }, meta: { flexDirection: "row", alignItems: "center", gap: 7 }, metaText: { color: travelColors.muted, fontSize: 13, flex: 1 },
  footer: { marginTop: 4, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }, price: { color: travelColors.primaryDark, fontSize: 18, fontWeight: "800" }, priceUnit: { color: travelColors.muted, fontSize: 11, marginTop: 2 },
  compare: { minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: travelColors.primary, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6 }, compareActive: { backgroundColor: travelColors.primary }, compareText: { color: travelColors.primary, fontSize: 12, fontWeight: "700" },
  skeleton: { height: 284, borderRadius: 22, overflow: "hidden", backgroundColor: "white", borderWidth: 1, borderColor: travelColors.line }, skeletonImage: { height: 164, backgroundColor: "#E5EFEA" }, skeletonBody: { padding: 16, gap: 12 }, skeletonLine: { height: 14, borderRadius: 7, backgroundColor: "#E5EFEA", width: "86%" },
  state: { alignItems: "center", paddingVertical: 48, paddingHorizontal: 30 }, stateIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: travelColors.soft, alignItems: "center", justifyContent: "center" }, stateTitle: { color: travelColors.ink, fontSize: 19, fontWeight: "800", marginTop: 16 }, stateText: { color: travelColors.muted, fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 8 }, stateButton: { minHeight: 46, marginTop: 18, paddingHorizontal: 20, borderRadius: 15, backgroundColor: travelColors.primary, alignItems: "center", justifyContent: "center" }, stateButtonText: { color: "white", fontSize: 14, fontWeight: "700" },
});
