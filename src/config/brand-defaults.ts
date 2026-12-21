/**
 * NƠI DUY NHẤT đặt tên web và màu chủ đạo mặc định.
 * Đổi giá trị ở đây (hoặc đặt VITE_APP_NAME / VITE_APP_TAGLINE / VITE_APP_PRIMARY_COLOR trong .env)
 * là mọi nơi đổi theo: logo chữ, tiêu đề trang, thẻ SEO, manifest, chân trang, logo ô vuông,
 * nút, liên kết, mục đang chọn, nhãn, hiệu ứng.
 *
 * File này dùng chung cho code chạy trên trình duyệt và vite.config.ts nên không import gì thêm.
 */
export const BRAND_DEFAULTS = {
  name: "JobHive",
  tagline: "Tìm việc làm nhanh, đúng người, đúng việc",
  primaryColor: "#e11d48",
  /**
   * Sắc đi kèm đã chọn cho màu mặc định (chỉ dùng khi màu chủ đạo đúng là primaryColor ở trên).
   * Để trống thì tự suy ra từ màu chủ đạo.
   *  - dark: chữ trên nền nhạt, liên kết, trạng thái hover / đậm
   *  - soft: nền nhạt của mục đang chọn và nhãn
   */
  shades: { dark: "#be123c", soft: "#ffe4e6" } as { dark?: string; soft?: string },
};

type Rgb = [number, number, number];

const parseHex = (hex: string): Rgb | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
};

const toHex = (rgb: Rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

/** Trộn màu với màu `to` theo tỉ lệ `amount` (0..1) */
const mix = (rgb: Rgb, to: Rgb, amount: number): Rgb => rgb.map((v, i) => v + (to[i] - v) * amount) as Rgb;

/** Màu hợp lệ (#rgb hoặc #rrggbb) thì dùng, không thì về màu mặc định */
export const normalizeColor = (value?: string | null): string => {
  const rgb = parseHex(value ?? "");
  return toHex(rgb ?? (parseHex(BRAND_DEFAULTS.primaryColor) as Rgb));
};

/**
 * Bộ màu suy ra từ MỘT màu chủ đạo:
 * - primary: nút, viền đang chọn, logo ô vuông
 * - dark: chữ liên kết, chữ mục đang chọn (đậm hơn để đủ tương phản trên nền trắng)
 * - deep: đầu tối của dải màu ở khung tìm kiếm trang chủ
 * - soft: nền nhạt của mục đang chọn / nhãn
 * - rgb: "r, g, b" để dùng trong rgba(var(--brand-rgb), 0.12)
 */
export const brandPalette = (color?: string | null) => {
  const primary = normalizeColor(color);
  const rgb = parseHex(primary) as Rgb;
  const chosen = primary === normalizeColor(BRAND_DEFAULTS.primaryColor) ? BRAND_DEFAULTS.shades : {};
  return {
    primary,
    dark: chosen.dark ? normalizeColor(chosen.dark) : toHex(mix(rgb, [0, 0, 0], 0.18)),
    deep: toHex(mix(rgb, [0, 0, 0], 0.62)),
    soft: chosen.soft ? normalizeColor(chosen.soft) : toHex(mix(rgb, [255, 255, 255], 0.9)),
    softer: toHex(mix(rgb, [255, 255, 255], 0.82)),
    rgb: rgb.join(", "),
  };
};

export type BrandPalette = ReturnType<typeof brandPalette>;

/** Khối CSS khai báo biến màu thương hiệu (chèn vào <head> trước khi JS tải xong) */
export const brandCssVars = (p: BrandPalette) =>
  `:root{--brand:${p.primary};--brand-dark:${p.dark};--brand-deep:${p.deep};--brand-soft:${p.soft};--brand-softer:${p.softer};--brand-rgb:${p.rgb}}`;

/** Logo ô vuông (SVG) theo màu chủ đạo: dùng cho favicon và logo trên giao diện */
export const brandLogoSvg = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${color}"/><path d="M18 24h28a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V28a4 4 0 0 1 4-4zm8-6h12a3 3 0 0 1 3 3v3h-4v-2h-10v2h-4v-3a3 3 0 0 1 3-3z" fill="#fff"/><path d="M14 34h36" stroke="${color}" stroke-width="3"/></svg>`;
