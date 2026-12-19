import { describe, expect, it } from "vitest";
import { safeRedirect } from "../safe-redirect";

describe("safeRedirect (chặn open redirect sau đăng nhập)", () => {
  it("cho phép đường dẫn nội bộ, giữ query và hash", () => {
    expect(safeRedirect("/viec-lam?q=react&page=2#top")).toBe("/viec-lam?q=react&page=2#top");
    expect(safeRedirect(encodeURIComponent("/viec-lam/abc-123?x=1"))).toBe("/viec-lam/abc-123?x=1");
    expect(safeRedirect("/admin/job/upsert?id=1")).toBe("/admin/job/upsert?id=1");
  });

  it("chặn URL sang trang khác", () => {
    const BACKSLASH = String.fromCharCode(92);
    for (const bad of [
      "https://evil.com",
      "http://evil.com/login",
      "//evil.com",
      `/${BACKSLASH}evil.com`,
      `${BACKSLASH}${BACKSLASH}evil.com`,
      `/abc${BACKSLASH}..${BACKSLASH}evil`,
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "evil.com",
      encodeURIComponent("//evil.com/x"),
      "/%5Cevil.com",
      `/${String.fromCharCode(9)}evil`,
      "https:evil.com",
    ]) {
      expect(safeRedirect(bad), bad).toBe("/");
    }
  });

  it("giá trị rỗng / sai kiểu trả về mặc định", () => {
    expect(safeRedirect(null)).toBe("/");
    expect(safeRedirect(undefined)).toBe("/");
    expect(safeRedirect("")).toBe("/");
    expect(safeRedirect("%E0%A4%A", "/home")).toBe("/home"); // chuỗi mã hóa hỏng
  });
});
