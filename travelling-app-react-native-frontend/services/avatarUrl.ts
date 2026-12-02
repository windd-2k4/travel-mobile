import api from "./api";

export function avatarUri(value?: string | null): string | undefined {
  if (!value) return undefined;
  if (/^(https?:|blob:|file:|data:image\/)/i.test(value)) return value;
  if (value.startsWith("/uploads/avatars/")) {
    return new URL(value, api.defaults.baseURL).toString();
  }
  return undefined;
}
