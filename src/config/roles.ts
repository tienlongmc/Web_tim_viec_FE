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

/**
 * Người dùng có được sửa / xoá dữ liệu thuộc công ty `companyId` không.
 * Quản trị: mọi công ty. Nhà tuyển dụng: chỉ công ty của chính mình. Ứng viên: không.
 * (Chỉ để ẩn nút trên giao diện; backend vẫn kiểm tra lại.)
 */
export const canManageCompany = (
  user: { role?: { _id?: string; name?: string } | null; company?: { _id?: string } | null },
  companyId?: string | null
): boolean => {
  const role = getAppRole(user.role);
  if (role === "admin") return true;
  if (role !== "employer") return false;
  return !!companyId && !!user.company?._id && user.company._id === companyId;
};
