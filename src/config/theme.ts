import type { ThemeConfig } from "antd";
import { BRAND } from "./brand";

/** Giao diện Ant Design dùng chung (màu thương hiệu lấy từ brand-defaults.ts, bo góc, phông hệ thống) */
export const THEME: ThemeConfig = {
  token: {
    colorPrimary: BRAND.colors.primary,
    colorLink: BRAND.colors.dark,
    colorLinkHover: BRAND.colors.primary,
    colorPrimaryHover: BRAND.colors.dark,
    colorPrimaryActive: BRAND.colors.dark,
    colorPrimaryBg: BRAND.colors.soft,
    colorPrimaryText: BRAND.colors.dark,
    borderRadius: 8,
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
    controlHeightLG: 44,
  },
  components: {
    // Mục đang chọn (thanh bên quản trị, menu): nền nhạt + chữ đậm để đủ tương phản
    Menu: { itemSelectedBg: BRAND.colors.soft, itemSelectedColor: BRAND.colors.dark },
  },
};
