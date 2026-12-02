import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AdminModalFrame } from "./admin/AdminMobileUi";
import UserAvatar from "./UserAvatar";
import { User, updateUser } from "../services/userService";
import {
  AvatarDraft,
  chooseAvatar,
  removeAvatar,
  uploadAvatar,
} from "../services/avatarService";
import { updateCachedUser } from "../services/authService";

export default function ProfileAvatarEditor({
  user,
  onClose,
  onSaved,
}: {
  user: User;
  onClose: () => void;
  onSaved: (user: User) => void;
}) {
  const [name, setName] = useState(user.name);
  const [draft, setDraft] = useState<AvatarDraft | null>(null);
  const [removed, setRemoved] = useState(false);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = picking || saving;
  const preview = draft?.uri || (removed ? undefined : user.avatarUrl);
  const select = async () => {
    try {
      const pending = chooseAvatar();
      setPicking(true);
      setError("");
      const selected = await pending;
      if (selected) {
        setDraft(selected);
        setRemoved(false);
      }
    } catch (cause: any) {
      setError(cause.message || "Không chọn được ảnh. Vui lòng thử lại.");
    } finally {
      setPicking(false);
    }
  };
  const save = async () => {
    if (!name.trim()) {
      setError("Vui lòng nhập họ tên.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = draft
        ? await uploadAvatar(draft, name.trim())
        : removed
          ? await removeAvatar(name.trim())
          : await updateUser(user.id, { name: name.trim() });
      await updateCachedUser(updated);
      onSaved(updated);
    } catch (cause: any) {
      setError(
        cause.response?.data?.message ||
          cause.message ||
          "Chưa lưu được hồ sơ. Vui lòng thử lại.",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <AdminModalFrame style={s.overlay}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>Chỉnh sửa thông tin</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng chỉnh sửa hồ sơ"
              disabled={busy}
              onPress={onClose}
              style={s.iconButton}
            >
              <Ionicons name="close" size={24} color="#607970" />
            </Pressable>
          </View>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={s.avatarRow}>
              <UserAvatar name={name} uri={preview} size={80} />
              <View style={{ flex: 1, gap: 4 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Chọn ảnh đại diện"
                  disabled={busy}
                  onPress={select}
                  style={({ pressed }) => [
                    s.choose,
                    pressed && s.pressed,
                    busy && s.disabled,
                  ]}
                >
                  {picking ? (
                    <ActivityIndicator color="#00846B" />
                  ) : (
                    <>
                      <Ionicons
                        name="image-outline"
                        size={18}
                        color="#00846B"
                      />
                      <Text style={s.link}>Chọn ảnh</Text>
                    </>
                  )}
                </Pressable>
                {!!preview && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => {
                      setDraft(null);
                      setRemoved(true);
                      setError("");
                    }}
                    style={s.remove}
                  >
                    <Text style={s.removeText}>Xóa ảnh đại diện</Text>
                  </Pressable>
                )}
              </View>
            </View>
            <Text style={s.hint}>
              Ảnh được cắt vuông và thu gọn. Chỉ cập nhật khi bạn nhấn Lưu.
            </Text>
            <View style={s.group}>
              <Text style={s.label}>
                Họ và tên <Text style={{ color: "#B42318" }}>*</Text>
              </Text>
              <TextInput
                accessibilityLabel="Họ và tên"
                value={name}
                onChangeText={setName}
                maxLength={100}
                editable={!busy}
                placeholder="Nhập họ tên"
                style={s.input}
              />
            </View>
            <View style={s.group}>
              <Text style={s.label}>Email</Text>
              <TextInput
                accessibilityLabel="Email"
                value={user.email}
                editable={false}
                style={[s.input, s.readonly]}
              />
              <Text style={s.hint}>Email không thể thay đổi</Text>
            </View>
            {!!error && (
              <Text accessibilityRole="alert" style={s.error}>
                {error}
              </Text>
            )}
          </ScrollView>
          <View style={s.footer}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={onClose}
              style={[s.button, s.cancel, busy && s.disabled]}
            >
              <Text style={s.label}>Hủy</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Lưu hồ sơ"
              disabled={busy}
              onPress={save}
              style={[s.button, s.save, busy && s.disabled]}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={s.saveText}>Lưu</Text>
              )}
            </Pressable>
          </View>
        </View>
      </AdminModalFrame>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(10,35,30,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    maxHeight: "94%",
    backgroundColor: "white",
    borderRadius: 24,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: "#E2EEE7",
  },
  title: { flex: 1, fontSize: 18, fontWeight: "700", color: "#103B37" },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { padding: 16, gap: 12 },
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  choose: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    backgroundColor: "#E0F6EC",
    paddingHorizontal: 12,
  },
  link: { fontSize: 14, fontWeight: "600", color: "#00846B" },
  remove: { minHeight: 44, justifyContent: "center", alignItems: "center" },
  removeText: { fontSize: 12, color: "#B42318" },
  hint: { fontSize: 11, lineHeight: 17, color: "#70877D" },
  group: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600", color: "#294E44" },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: "#D9E8DF",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#103B37",
    backgroundColor: "#F9FCFA",
  },
  readonly: { backgroundColor: "#F2F5F3", color: "#70877D" },
  footer: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderColor: "#E2EEE7",
  },
  button: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  save: { backgroundColor: "#00846B" },
  cancel: { backgroundColor: "#F0F5F2" },
  saveText: { fontSize: 14, fontWeight: "700", color: "white" },
  error: { color: "#B42318", fontSize: 13, lineHeight: 20 },
  pressed: { opacity: 0.65 },
  disabled: { opacity: 0.5 },
});
