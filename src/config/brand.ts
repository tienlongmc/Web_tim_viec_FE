/** Thông tin thương hiệu đọc từ biến môi trường, có giá trị mặc định. */
const env = import.meta.env;

export const BRAND = {
  name: env.VITE_APP_NAME?.trim() || "ViecLamNhanh",
  tagline: env.VITE_APP_TAGLINE?.trim() || "Tìm việc làm nhanh, đúng người, đúng việc",
  contactEmail: env.VITE_APP_CONTACT_EMAIL?.trim() || "lienhe@example.com",
  logo: env.VITE_APP_LOGO?.trim() || "/logo.svg",
};
