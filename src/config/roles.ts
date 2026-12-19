/** Vai trò phía FE, khớp với BE (src/auth/access.util.ts). */
export type AppRole = "admin" | "employer" | "candidate";

export const ADMIN_ROLE_NAMES = ["SUPER_ADMIN", "ADMIN"];
export const HR_ROLE_NAMES = ["HR"];
export const HR_ROLE_ID = "675f030cb278f288aa3b2cea";
export const CANDIDATE_ROLE_NAMES = ["NORMAL_USER"];

export const getAppRole = (role?: { _id?: string; name?: string } | null): AppRole => {
  const name = (role?.name ?? "").toUpperCase();
  if (ADMIN_ROLE_NAMES.includes(name)) return "admin";
  if (HR_ROLE_NAMES.includes(name) || role?._id === HR_ROLE_ID) return "employer";
  if (!name || CANDIDATE_ROLE_NAMES.includes(name)) return "candidate";
  // Role tùy chỉnh do admin tạo: coi là nhân sự quản trị (menu admin vẫn ẩn theo permission)
  return "employer";
};

/** Có được vào khu /admin không (admin hoặc nhà tuyển dụng) */
export const canAccessAdmin = (role?: { _id?: string; name?: string } | null) =>
  getAppRole(role) !== "candidate";
