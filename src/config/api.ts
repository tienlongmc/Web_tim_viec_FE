import {
  IBackendRes,
  ICompany,
  IAccount,
  IUser,
  IModelPaginate,
  IGetAccount,
  IJob,
  IResume,
  IPermission,
  IRole,
  ISubscribers,
  IUserProfile,
  IJobSuggest,
} from "@/types/backend";
import { http } from "./axios-customize";
import { getCaps } from "./backend";
import { ENV } from "./env";
import { setSessionHint } from "./token";

/**
 * 
Module Auth
 */
export const callRegister = (
  name: string,
  email: string,
  password: string,
  age: number,
  gender: string,
  address: string
) => {
  return http.post<IBackendRes<IUser>>("/api/v1/auth/register", {
    name,
    email,
    password,
    age,
    gender,
    address,
  });
};

export const callLogin = (username: string, password: string) => {
  return http.post<IBackendRes<IAccount>>("/api/v1/auth/login", {
    username,
    password,
  });
};

/** silent: 401 thì không báo "hết phiên" (dùng khi khôi phục phiên lúc mở app) */
export const callFetchAccount = (silent = false) => {
  return http.get<IBackendRes<IGetAccount>>("/api/v1/auth/account", { silentAuth: silent });
};

export const callRefreshToken = () => {
  return http.get<IBackendRes<IAccount>>("/api/v1/auth/refresh");
};

export const callLogout = () => {
  return http.post<IBackendRes<string>>("/api/v1/auth/logout");
};

/**
 * Upload single file
 */
export const callUploadSingleFile = (file: Blob, folderType: "resume" | "company" | "user" | "avatar" | string) => {
  const bodyFormData = new FormData();
  bodyFormData.append("fileUpload", file);
  return http.post<IBackendRes<{ fileName: string; path?: string }>>("/api/v1/files/upload", bodyFormData, {
    headers: { folder_type: folderType },
    timeout: 120000,
  });
};

/**
 * 
Module Company
 */
export const callCreateCompany = (
  name: string,
  address: string,
  description: string,
  logo: string
) => {
  return http.post<IBackendRes<ICompany>>("/api/v1/companies", {
    name,
    address,
    description,
    logo,
  });
};

export const callUpdateCompany = (
  id: string,
  name: string,
  address: string,
  description: string,
  logo: string
) => {
  return http.patch<IBackendRes<ICompany>>(`/api/v1/companies/${id}`, {
    name,
    address,
    description,
    logo,
  });
};

export const callDeleteCompany = (id: string) => {
  return http.delete<IBackendRes<ICompany>>(`/api/v1/companies/${id}`);
};

export const callFetchCompany = (query: string) => {
  return http.get<IBackendRes<IModelPaginate<ICompany>>>(
    `/api/v1/companies?${query}`
  );
};

export const callFetchCompanyById = (id: string) => {
  return http.get<IBackendRes<ICompany>>(`/api/v1/companies/${id}`);
};

/**
 * 
Module User
 */
/** Dữ liệu quản trị gửi khi tạo / sửa người dùng (role là mã vai trò; company null = gỡ khỏi công ty) */
export interface IUserPayload {
  name: string;
  email: string;
  password?: string;
  age?: number;
  gender?: string;
  address?: string;
  role?: string;
  company?: { _id: string; name: string } | null;
}

/** Backend cũ chỉ có POST /users/post_user; backend mới dùng POST /users */
export const callCreateUser = (user: IUserPayload) => {
  const path = getCaps()?.v2 === false ? "/api/v1/users/post_user" : "/api/v1/users";
  return http.post<IBackendRes<IUser>>(path, { ...user });
};

export const callUpdateUser = (user: IUserPayload, id: string) => {
  return http.patch<IBackendRes<IUser>>(`/api/v1/users/${id}`, { ...user });
};

export const callDeleteUser = (id: string) => {
  return http.delete<IBackendRes<IUser>>(`/api/v1/users/${id}`);
};

export const callFetchUser = (query: string) => {
  return http.get<IBackendRes<IModelPaginate<IUser>>>(
    `/api/v1/users?${query}`
  );
};
export const callFetchUserById = (id: string) => {
  return http.get<IBackendRes<IUser>>(`/api/v1/users/${id}`);
};
/** Backend cũ: người dùng tự sửa hồ sơ qua PATCH /users/:id, chỉ nhận name, age, address */
export const callUpdateUserBasic = (id: string, data: { name: string; age?: number; address?: string }) => {
  return http.patch<IBackendRes<IUser>>(`/api/v1/users/${id}`, data);
};
export const callUpdateUserConnected = (
  userId: string,
  connectedIds: string[]
) => {
  return http.patch<IBackendRes<IUser>>(`/api/v1/users/${userId}`, {
    connected: connectedIds,
  });
};
export const callChangePassword = (
  userId: string,
  oldPassword: string,
  newPassword: string
) => {
  return http.put<IBackendRes<IUser>>(`/api/v1/users/change-password`, {
    old_password: oldPassword,
    new_password: newPassword,
  });
};

/**
 * 
Module Job
 */
export const callCreateJob = (job: IJob) => {
  return http.post<IBackendRes<IJob>>("/api/v1/jobs", { ...job });
};

export const callUpdateJob = (job: IJob, id: string) => {
  return http.patch<IBackendRes<IJob>>(`/api/v1/jobs/${id}`, { ...job });
};

export const callDeleteJob = (id: string) => {
  return http.delete<IBackendRes<IJob>>(`/api/v1/jobs/${id}`);
};

export const callFetchJob = (query: string) => {
  return http.get<IBackendRes<IModelPaginate<IJob>>>(`/api/v1/jobs?${query}`);
};

export const callFetchJobById = (id: string) => {
  return http.get<IBackendRes<IJob>>(`/api/v1/jobs/${id}`);
};

export const callSearchJobByLocationAndSkills = (
  skills: string[],
  locations: string[],
  search: string
) => {
  return http.post<IBackendRes<IJob[]>>("/api/v1/jobs/search", {
    skills,
    location: locations,
    search,
  });
};
/**
 * 
Module Resume
 */
export const callCreateResume = (url: string, companyId?: string, jobId?: string) => {
  return http.post<IBackendRes<IResume>>("/api/v1/resumes", {
    url,
    companyId,
    jobId,
  });
};

export const callUpdateResumeStatus = (id: string, status: string) => {
  return http.patch<IBackendRes<IResume>>(`/api/v1/resumes/${id}`, { status });
};

export const callDeleteResume = (id: string) => {
  return http.delete<IBackendRes<IResume>>(`/api/v1/resumes/${id}`);
};

export const callFetchResume = (query: string) => {
  return http.get<IBackendRes<IModelPaginate<IResume>>>(
    `/api/v1/resumes?${query}`
  );
};

export const callFetchResumeById = (id: string) => {
  return http.get<IBackendRes<IResume>>(`/api/v1/resumes/${id}`);
};

export const callFetchResumeByUser = () => {
  return http.post<IBackendRes<IResume[]>>(`/api/v1/resumes/by-user`);
};

/**
 * 
Module Permission
 */
export const callCreatePermission = (permission: IPermission) => {
  return http.post<IBackendRes<IPermission>>("/api/v1/permissions", {
    ...permission,
  });
};

export const callUpdatePermission = (permission: IPermission, id: string) => {
  return http.patch<IBackendRes<IPermission>>(`/api/v1/permissions/${id}`, {
    ...permission,
  });
};

export const callDeletePermission = (id: string) => {
  return http.delete<IBackendRes<IPermission>>(`/api/v1/permissions/${id}`);
};

export const callFetchPermission = (query: string) => {
  return http.get<IBackendRes<IModelPaginate<IPermission>>>(
    `/api/v1/permissions?${query}`
  );
};

export const callFetchPermissionById = (id: string) => {
  return http.get<IBackendRes<IPermission>>(`/api/v1/permissions/${id}`);
};

/**
 * 
Module Role
 */
export const callCreateRole = (role: IRole) => {
  return http.post<IBackendRes<IRole>>("/api/v1/roles", { ...role });
};

export const callUpdateRole = (role: IRole, id: string) => {
  return http.patch<IBackendRes<IRole>>(`/api/v1/roles/${id}`, { ...role });
};

export const callDeleteRole = (id: string) => {
  return http.delete<IBackendRes<IRole>>(`/api/v1/roles/${id}`);
};

export const callFetchRole = (query: string) => {
  return http.get<IBackendRes<IModelPaginate<IRole>>>(
    `/api/v1/roles?${query}`
  );
};

export const callFetchRoleById = (id: string) => {
  return http.get<IBackendRes<IRole>>(`/api/v1/roles/${id}`);
};

/**
 * 
Module Subscribers
 */
export const callCreateSubscriber = (subs: ISubscribers) => {
  return http.post<IBackendRes<ISubscribers>>("/api/v1/subscribers", {
    ...subs,
  });
};

export const callGetSubscriberSkills = () => {
  return http.post<IBackendRes<ISubscribers>>("/api/v1/subscribers/skills");
};

export const callUpdateSubscriber = (subs: ISubscribers) => {
  return http.patch<IBackendRes<ISubscribers>>(`/api/v1/subscribers`, {
    ...subs,
  });
};

export const callDeleteSubscriber = (id: string) => {
  return http.delete<IBackendRes<ISubscribers>>(`/api/v1/subscribers/${id}`);
};

export const callFetchSubscriber = (query: string) => {
  return http.get<IBackendRes<IModelPaginate<ISubscribers>>>(
    `/api/v1/subscribers?${query}`
  );
};

export const callFetchSubscriberById = (id: string) => {
  return http.get<IBackendRes<ISubscribers>>(`/api/v1/subscribers/${id}`);
};

export const callFetchManagementStats = () => {
  return http.get<
    IBackendRes<{
      totalUsers?: number;
      totalCompanies?: number;
      totalJobs?: number;
      totalResumes?: number;
    }>
  >("/api/v1/management/");
};

/**
 * Đăng nhập Google: chuyển trang sang BE; BE redirect về FRONTEND_URL/auth/callback (không kèm token),
 * FE gọi /auth/refresh để lấy access token. `redirect` chỉ là đường dẫn nội bộ.
 */
export const callGoogleLogin = (redirect = "/") => {
  // khi quay lại từ Google, app phải thử khôi phục phiên bằng cookie
  setSessionHint("1");
  const target = redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/";
  window.location.href = `${ENV.BACKEND_URL}/api/v1/auth/google/login?redirect=${encodeURIComponent(target)}`;
};

export const callCheckCode = (_id: string, code: string) =>
  http.post<IBackendRes<unknown>>("/api/v1/auth/check-code", { _id, code });

/** Gửi lại mã kích hoạt (luôn trả 200; _id chỉ có khi tài khoản tồn tại và chưa kích hoạt) */
export const callResendActivation = (email: string) =>
  http.post<IBackendRes<{ _id?: string }>>("/api/v1/auth/retry-active", { email });

export const callForgotPassword = (email: string) =>
  http.post<IBackendRes<unknown>>("/api/v1/auth/forgot-password", { email });

export const callResetPassword = (email: string, code: string, password: string) =>
  http.post<IBackendRes<unknown>>("/api/v1/auth/reset-password", { email, code, password });

// chat
export const callChatToken = async () => {
  const res = await http.get<{
    statusCode: number;
    message: string;
    data: string;
  }>("/api/v1/users/chat/token");
  return res.data;
};

/**
 * Tìm việc / chi tiết (hợp đồng BE go-live/optimize).
 * skipAuth: luôn lấy "góc nhìn khách" (chỉ tin đang mở, chưa hết hạn) kể cả khi admin/HR đang đăng nhập.
 */
const PUBLIC = { skipAuth: true } as const;

export const callSearchJobs = (query: string) =>
  http.get<IBackendRes<IModelPaginate<IJob>>>(`/api/v1/jobs?${query}`, PUBLIC);

export const callSuggestJobs = (q: string) =>
  http.get<IBackendRes<IJobSuggest[]>>(`/api/v1/jobs/suggest?q=${encodeURIComponent(q)}`, PUBLIC);

export const callFetchSimilarJobs = (id: string) =>
  http.get<IBackendRes<IJob[]>>(`/api/v1/jobs/${id}/similar`, PUBLIC);

/** Việc đã lưu */
export const callFetchSavedJobs = (current = 1, pageSize = 10) =>
  http.get<IBackendRes<IModelPaginate<IJob>>>(`/api/v1/users/saved-jobs?current=${current}&pageSize=${pageSize}`);

export const callFetchSavedJobIds = () => http.get<IBackendRes<string[]>>("/api/v1/users/saved-jobs/ids");

export const callSaveJob = (jobId: string) =>
  http.post<IBackendRes<{ jobId: string; saved: boolean }>>(`/api/v1/users/saved-jobs/${jobId}`);

export const callUnsaveJob = (jobId: string) =>
  http.delete<IBackendRes<{ jobId: string; saved: boolean }>>(`/api/v1/users/saved-jobs/${jobId}`);

/** Việc đã ứng tuyển (phân trang). jobId: kiểm tra đã ứng tuyển 1 việc cụ thể chưa */
export const callFetchMyResumes = (current = 1, pageSize = 10, jobId?: string) =>
  http.get<IBackendRes<IModelPaginate<IResume>>>(
    `/api/v1/resumes/by-user?current=${current}&pageSize=${pageSize}${jobId ? `&jobId=${jobId}` : ""}`
  );

/** Hồ sơ ứng viên */
export const callFetchProfile = () => http.get<IBackendRes<IUserProfile>>("/api/v1/users/profile");

/** Trường gửi null = xóa giá trị (BE: UpdateProfileDto, chỉ nhận các trường hồ sơ) */
export const callUpdateProfile = (profile: Partial<Record<keyof IUserProfile, unknown>>) =>
  http.patch<IBackendRes<IUserProfile>>("/api/v1/users/profile", profile);

/** Danh sách người đã kết nối chat (đã populate tên, avatar) */
export const callFetchChatList = () =>
  http.get<IBackendRes<{ _id: string; name: string; avatar?: string; email?: string }[]>>("/api/v1/users/listChat/connect");
