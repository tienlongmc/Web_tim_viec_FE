import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import {
  callFetchCompany,
  callFetchCompanyById,
  callFetchJobById,
  callFetchMyResumes,
  callFetchProfile,
  callFetchResumeByUser,
  callFetchSavedJobs,
  callFetchSimilarJobs,
  callFetchUserById,
  callSearchJobs,
  callSuggestJobs,
} from "./api";
import { ApiError, getErrorMessage, isOk } from "./axios-customize";
import { ensureCaps } from "./backend";
import { buildJobQuery, containsParam } from "./job-query";
import type { IJobListParams } from "./job-query";
import { queryClient } from "./query-client";
import { readLocalSaved } from "./saved-jobs";
import type { IBackendRes, ICompany, IJob, IJobSuggest, IModelPaginate, IResume, IUserProfile } from "@/types/backend";

/**
 * Định nghĩa truy vấn dữ liệu dùng chung (TanStack Query).
 * Mỗi truy vấn tự chờ kết quả nhận biết backend (ensureCaps) rồi chọn API mới hoặc API cũ,
 * nên các màn hình không phải quan tâm backend là bản nào.
 * Khóa bắt đầu bằng "me" là dữ liệu riêng của tài khoản => xóa khi đăng xuất.
 */

/** Body {statusCode, message, data} -> data, hoặc ném ApiError (có statusCode) */
export const unwrap = async <T>(request: Promise<IBackendRes<T>>): Promise<T> => {
  const res = await request;
  if (isOk(res) && res.data !== undefined && res.data !== null) return res.data;
  const code = Number(res?.statusCode);
  throw new ApiError(getErrorMessage(res), Number.isFinite(code) ? code : 0);
};

/** Backend cũ trả chuỗi ("not found job") với mã 200 khi không tìm thấy => phải kiểm tra là object có _id */
const isDoc = (v: unknown): v is { _id: string } => !!v && typeof v === "object" && "_id" in v;

const refId = (v: unknown): string | undefined => (v && typeof v === "object" ? String((v as { _id?: unknown })._id ?? "") : v ? String(v) : undefined);

// ---------------------------------------------------------------------------
// Việc làm
// ---------------------------------------------------------------------------

export const jobListQuery = (params: IJobListParams) =>
  queryOptions({
    queryKey: ["jobs", "list", params] as const,
    queryFn: async () => {
      const { v2 } = await ensureCaps();
      return unwrap<IModelPaginate<IJob>>(callSearchJobs(buildJobQuery(params, v2)));
    },
    placeholderData: keepPreviousData,
  });

export const jobDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["jobs", "detail", id] as const,
    queryFn: async (): Promise<IJob> => {
      const job = await unwrap<IJob>(callFetchJobById(id));
      if (!isDoc(job)) throw new ApiError("Không tìm thấy tin tuyển dụng", 404);
      return job;
    },
  });

/** Việc tương tự: backend mới có API riêng; bản cũ (hoặc API lỗi) thì lấy việc cùng kỹ năng */
export const similarJobsQuery = (job: Pick<IJob, "_id" | "skills">) =>
  queryOptions({
    queryKey: ["jobs", "similar", job._id] as const,
    queryFn: async (): Promise<IJob[]> => {
      const { v2 } = await ensureCaps();
      if (v2) {
        const res = await callFetchSimilarJobs(job._id as string);
        if (Array.isArray(res?.data)) return res.data;
      }
      const skills = (job.skills ?? []).slice(0, 3);
      if (!skills.length) return [];
      const fb = await callSearchJobs(buildJobQuery({ skills, pageSize: 7 }, v2));
      return (fb?.data?.result ?? []).filter((j) => j._id !== job._id).slice(0, 6);
    },
    staleTime: 5 * 60_000,
  });

/** Gợi ý từ khóa. Có cache 5 phút. */
export const fetchSuggestions = (q: string): Promise<IJobSuggest[]> =>
  queryClient.fetchQuery({
    queryKey: ["jobs", "suggest", q.toLowerCase()] as const,
    queryFn: async (): Promise<IJobSuggest[]> => {
      const { v2 } = await ensureCaps();
      if (v2) {
        const res = await callSuggestJobs(q);
        if (Array.isArray(res?.data)) return res.data;
      }
      const fb = await callSearchJobs(buildJobQuery({ q, pageSize: 8 }, v2));
      return (fb?.data?.result ?? []).map((j) => ({ _id: j._id as string, name: j.name, slug: j.slug }));
    },
    staleTime: 5 * 60_000,
  });

// ---------------------------------------------------------------------------
// Công ty
// ---------------------------------------------------------------------------

export const companyListQuery = (params: { page: number; pageSize: number; keyword?: string }) =>
  queryOptions({
    queryKey: ["companies", "list", params] as const,
    queryFn: async () => {
      const { v2 } = await ensureCaps();
      let query = `current=${params.page}&pageSize=${params.pageSize}&sort=-updatedAt`;
      if (params.keyword?.trim()) query += `&${containsParam("name", params.keyword, v2)}`;
      return unwrap<IModelPaginate<ICompany>>(callFetchCompany(query));
    },
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });

export const companyDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["companies", "detail", id] as const,
    queryFn: async (): Promise<ICompany> => {
      const company = await unwrap<ICompany>(callFetchCompanyById(id));
      if (!isDoc(company)) throw new ApiError("Không tìm thấy công ty", 404);
      return company;
    },
    staleTime: 5 * 60_000,
  });

// ---------------------------------------------------------------------------
// Dữ liệu riêng của tài khoản
// ---------------------------------------------------------------------------

/**
 * Việc đã lưu (1 trang).
 * Backend cũ: lấy id lưu trên trình duyệt rồi tải chi tiết từng việc (việc đã bị xóa thì bỏ qua).
 */
export const savedJobsQuery = (userId: string, page: number, pageSize: number) =>
  queryOptions({
    queryKey: ["me", "saved-jobs", userId, page, pageSize] as const,
    queryFn: async (): Promise<IModelPaginate<IJob>> => {
      const { v2 } = await ensureCaps();
      if (v2) return unwrap<IModelPaginate<IJob>>(callFetchSavedJobs(page, pageSize));
      const ids = readLocalSaved(userId);
      const pageIds = ids.slice((page - 1) * pageSize, page * pageSize);
      const jobs = await Promise.all(pageIds.map((id) => queryClient.fetchQuery(jobDetailQuery(id)).catch(() => null)));
      return {
        meta: { current: page, pageSize, pages: Math.ceil(ids.length / pageSize), total: ids.length },
        result: jobs.filter((j): j is IJob => !!j),
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

/** Toàn bộ hồ sơ đã nộp (POST /resumes/by-user, có ở cả 2 bản backend), mới nhất trước */
export const myResumeHistoryQuery = () =>
  queryOptions({
    queryKey: ["me", "resume-history"] as const,
    queryFn: async (): Promise<IResume[]> => {
      const res = await callFetchResumeByUser();
      if (Array.isArray(res?.data)) return res.data;
      if (isOk(res)) return [];
      throw new ApiError(getErrorMessage(res, "Không tải được danh sách ứng tuyển."), Number(res?.statusCode) || 0);
    },
    staleTime: 0,
  });

/** Việc đã ứng tuyển (1 trang). Backend cũ không có phân trang => chia trang ở trình duyệt. */
export const myResumesQuery = (page: number, pageSize: number) =>
  queryOptions({
    queryKey: ["me", "resumes", page, pageSize] as const,
    queryFn: async (): Promise<IModelPaginate<IResume>> => {
      const { v2 } = await ensureCaps();
      if (v2) {
        const res = await callFetchMyResumes(page, pageSize);
        if (res?.data && Array.isArray(res.data.result)) return res.data;
      }
      const all = await queryClient.fetchQuery(myResumeHistoryQuery());
      return {
        meta: { current: page, pageSize, pages: Math.ceil(all.length / pageSize), total: all.length },
        result: all.slice((page - 1) * pageSize, page * pageSize),
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

/** Đã ứng tuyển việc này chưa (để đổi nút thành "Đã ứng tuyển") */
export const appliedQuery = (jobId: string) =>
  queryOptions({
    queryKey: ["me", "applied", jobId] as const,
    queryFn: async (): Promise<boolean> => {
      const { v2 } = await ensureCaps();
      if (v2) {
        const res = await callFetchMyResumes(1, 1, jobId);
        const result = res?.data?.result;
        if (Array.isArray(result)) {
          if (!result.length) return false;
          // chỉ tin kết quả khi backend thật sự lọc theo jobId
          if (refId(result[0].jobId) === jobId) return true;
        }
      }
      const all = await queryClient.fetchQuery(myResumeHistoryQuery());
      return all.some((r) => refId(r.jobId) === jobId);
    },
    staleTime: 0,
  });

/**
 * Hồ sơ của tôi. Backend mới: GET /users/profile (đủ trường).
 * Backend cũ: GET /users/:id (chỉ có tên, tuổi, giới tính, địa chỉ).
 */
export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["me", "profile", userId] as const,
    queryFn: async (): Promise<IUserProfile> => {
      const { v2 } = await ensureCaps();
      if (v2) {
        const res = await callFetchProfile();
        if (isDoc(res?.data)) return res.data;
      }
      const res = await callFetchUserById(userId);
      if (isDoc(res?.data)) return res.data as IUserProfile;
      throw new ApiError(getErrorMessage(res, "Không tải được hồ sơ."), Number(res?.statusCode) || 500);
    },
    staleTime: 0,
  });

export const errorMessage = (error: unknown, fallback = "Có lỗi xảy ra, vui lòng thử lại.") =>
  error instanceof Error && error.message ? error.message : fallback;

export const errorStatus = (error: unknown) => (error instanceof ApiError ? error.statusCode : 0);
