import { BRAND_DEFAULTS, brandPalette } from "./brand-defaults";

/** Thông tin thương hiệu đọc từ biến môi trường, mặc định lấy ở brand-defaults.ts (nơi duy nhất đặt tên / màu). */
const env = import.meta.env;

export const BRAND = {
  name: env.VITE_APP_NAME?.trim() || BRAND_DEFAULTS.name,
  tagline: env.VITE_APP_TAGLINE?.trim() || BRAND_DEFAULTS.tagline,
  contactEmail: env.VITE_APP_CONTACT_EMAIL?.trim() || "lienhe@example.com",
  logo: env.VITE_APP_LOGO?.trim() || "/logo.svg",
  /** Bộ màu suy ra từ màu chủ đạo */
  colors: brandPalette(env.VITE_APP_PRIMARY_COLOR),
};
