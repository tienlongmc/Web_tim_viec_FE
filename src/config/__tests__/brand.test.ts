import { describe, expect, it } from "vitest";
import { BRAND_DEFAULTS, brandCssVars, brandLogoSvg, brandPalette, normalizeColor } from "../brand-defaults";
import { BRAND } from "../brand";
import { THEME } from "../theme";

describe("thương hiệu: tên và màu chủ đạo đặt ở một chỗ", () => {
  it("tên, khẩu hiệu, màu Ant Design lấy từ brand-defaults", () => {
    expect(BRAND.name).toBe(BRAND_DEFAULTS.name);
    expect(BRAND.tagline).toBe(BRAND_DEFAULTS.tagline);
    expect(THEME.token?.colorPrimary).toBe(normalizeColor(BRAND_DEFAULTS.primaryColor));
    expect(THEME.token?.colorLink).toBe(brandPalette(BRAND_DEFAULTS.primaryColor).dark);
  });

  it("đổi một màu là cả bộ màu đổi theo", () => {
    const p = brandPalette("#1677ff");
    expect(p.primary).toBe("#1677ff");
    expect(p.rgb).toBe("22, 119, 255");
    expect(p.dark).not.toBe(p.primary);
    expect(p.soft).not.toBe(p.primary);
    const css = brandCssVars(p);
    expect(css).toContain("--brand:#1677ff");
    expect(css).toContain("--brand-rgb:22, 119, 255");
    expect(brandLogoSvg(p.primary)).toContain('fill="#1677ff"');
  });

  it("tên JobHive, màu đỏ hồng #E11D48 với các sắc đã chọn", () => {
    expect(BRAND.name).toBe("JobHive");
    expect(BRAND.colors).toMatchObject({ primary: "#e11d48", dark: "#be123c", soft: "#ffe4e6", rgb: "225, 29, 72" });
  });

  it("màu sai định dạng thì dùng màu mặc định; #rgb được mở rộng", () => {
    expect(normalizeColor("xanh")).toBe(normalizeColor(BRAND_DEFAULTS.primaryColor));
    expect(normalizeColor("")).toBe(normalizeColor(BRAND_DEFAULTS.primaryColor));
    expect(normalizeColor("#F00")).toBe("#ff0000");
  });
});
