/**
 * Chuỗi tiếng Việt -> slug không dấu dùng trong URL ("Kế toán Đà Nẵng" -> "ke-toan-da-nang").
 * Phải khớp với slugify() trong scripts/generate-sitemap.mjs.
 */
export const convertSlug = (input: string) =>
  String(input ?? "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

/** Màu hiển thị phương thức HTTP ở màn quản lý quyền */
export function colorMethod(method: "POST" | "PUT" | "PATCH" | "GET" | "DELETE" | string) {
  switch (method) {
    case "POST":
      return "#389e0d";
    case "PUT":
    case "PATCH":
      return "#d46b08";
    case "GET":
      return "#0958d9";
    case "DELETE":
      return "#cf1322";
    default:
      return "#434343";
  }
}
