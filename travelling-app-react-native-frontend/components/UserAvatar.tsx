import React, { useEffect, useState } from "react";
import { Image, StyleProp, Text, View, ViewStyle } from "react-native";
import { avatarUri } from "../services/avatarUrl";

export default function UserAvatar({
  name,
  uri,
  size = 40,
  radius = size / 2,
  style,
}: {
  name?: string;
  uri?: string | null;
  size?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const source = avatarUri(uri);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [source]);
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: "#E0F6EC",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          flexShrink: 0,
        },
        style,
      ]}
    >
      {source && !failed ? (
        <Image
          source={{ uri: source }}
          resizeMode="cover"
          accessibilityLabel={"Ảnh đại diện " + (name || "tài khoản")}
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <Text
          style={{
            fontSize: Math.round(size * 0.37),
            fontWeight: "800",
            color: "#00846B",
          }}
        >
          {name?.trim().charAt(0).toUpperCase() || "U"}
        </Text>
      )}
    </View>
  );
}
