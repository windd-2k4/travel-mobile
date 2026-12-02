import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import api from "./api";
import { User } from "./userService";
import { updateCachedUser } from "./authService";

export type AvatarDraft = { uri: string };
export async function chooseAvatar(): Promise<AvatarDraft | null> {
  // Open immediately from the press event, preserving web user activation.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: Platform.OS !== "web",
    aspect: [1, 1],
    quality: 0.9,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  if ((asset.fileSize || 0) > 20 * 1024 * 1024)
    throw new Error("Hãy chọn ảnh nhỏ hơn 20 MB.");
  const side = Math.min(asset.width, asset.height);
  if (!side) throw new Error("Không đọc được ảnh đã chọn.");
  const context = ImageManipulator.manipulate(asset.uri);
  const image = await context
    .crop({
      originX: Math.floor((asset.width - side) / 2),
      originY: Math.floor((asset.height - side) / 2),
      width: side,
      height: side,
    })
    .resize({ width: 512, height: 512 })
    .renderAsync();
  try {
    const saved = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.85,
    });
    return { uri: saved.uri };
  } finally {
    image.release();
    context.release();
  }
}

export async function uploadAvatar(
  draft: AvatarDraft,
  name: string,
): Promise<User> {
  const form = new FormData();
  form.append("name", name);
  if (Platform.OS === "web") {
    const response = await fetch(draft.uri);
    form.append("avatar", await response.blob(), "avatar.jpg");
  } else {
    form.append("avatar", {
      uri: draft.uri,
      name: "avatar.jpg",
      type: "image/jpeg",
    } as any);
  }
  const { data } = await api.put<User>("/users/me/avatar", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 30000,
  });
  await updateCachedUser(data);
  return data;
}

export async function removeAvatar(name: string): Promise<User> {
  const { data } = await api.delete<User>("/users/me/avatar", {
    data: { name },
  });
  await updateCachedUser(data);
  return data;
}
