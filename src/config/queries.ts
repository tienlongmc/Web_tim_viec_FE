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
  callSearchJobs,
  callSuggestJobs,
} from "./api";
import { ApiError, getErrorMessage } from "./axios-customize";
import { buildSuggestFallbackQuery } from "./job-query";
import { queryClient } from "./query-client";
import type { IBackendRes, ICompany, IJob, IJobSuggest, IModelPaginate, IResume, IUserProfile } from "@/types/backend";

/**
 * Định nghĩa truy vấn dữ liệu dùng chung (TanStack Query).
 * Khóa bắt đầu bằng "me" là dữ liệu riêng của tài khoản => xóa khi đăng xuất.
 */

/** Body {statusCode, message, data} -> data, hoặc ném ApiError (có statusCode) */
export const unwrap = async <T>(request: Promise<IBackendRes<T>>): Promise<T> => {
  const res = await request;
  const code = Number(res?.statusCode);
  if (code >= 200 && code < 300 && res.data !== undefined && res.data !== null) return res.data;
  throw new ApiError(getErrorMessage(res), Number.isFinite(code) ? code : 0);
};

const isDoc = (v: unknown): v is { _id: string } => !!v && typeof v === "object" && "_id" in v;

export const jobListQuery = (query: string) =>
  queryOptions({
    queryKey: ["jobs", "list", query] as const,
    queryFn: () => unwrap<IModelPaginate<IJob>>(callSearchJobs(query)),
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

export const similarJobsQuery = (job: Pick<IJob, "_id" | "skills">) =>
  queryOptions({
    queryKey: ["jobs", "similar", job._id] as const,
    queryFn: async (): Promise<IJob[]> => {
      const res = await callFetchSimilarJobs(job._id as string);
      if (Array.isArray(res?.data)) return res.data;
      // dự phòng: lọc theo kỹ năng
      const skills = (job.skills ?? []).slice(0, 3).map(encodeURIComponent).join(",");
      const fb = await callSearchJobs(`current=1&pageSize=7${skills ? `&skills=${skills}` : ""}&sort=-updatedAt`);
      return (fb?.data?.result ?? []).filter((j) => j._id !== job._id).slice(0, 6);
    },
    staleTime: 5 * 60_000,
  });

/** Gợi ý từ khóa: GET /jobs/suggest, dự phòng GET /jobs?name=/q/i. Có cache 5 phút. */
export const fetchSuggestions = (q: string): Promise<IJobSuggest[]> =>
  queryClient.fetchQuery({
    queryKey: ["jobs", "suggest", q.toLowerCase()] as const,
    queryFn: async (): Promise<IJobSuggest[]> => {
      const res = await callSuggestJobs(q);
      if (Array.isArray(res?.data)) return res.data;
      const fb = await callSearchJobs(buildSuggestFallbackQuery(q));
      return (fb?.data?.result ?? []).map((j) => ({ _id: j._id as string, name: j.name, slug: j.slug }));
    },
    staleTime: 5 * 60_000,
  });

export const companyListQuery = (query: string) =>
  queryOptions({
    queryKey: ["companies", "list", query] as const,
    queryFn: () => unwrap<IModelPaginate<ICompany>>(callFetchCompany(query)),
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

// ----- dữ liệu riêng của tài khoản -----

export const savedJobsQuery = (page: number, pageSize: number) =>
  queryOptions({
    queryKey: ["me", "saved-jobs", page, pageSize] as const,
    queryFn: () => unwrap<IModelPaginate<IJob>>(callFetchSavedJobs(page, pageSize)),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

export const myResumesQuery = (page: number, pageSize: number) =>
  queryOptions({
    queryKey: ["me", "resumes", page, pageSize] as const,
    queryFn: async (): Promise<IModelPaginate<IResume>> => {
      const res = await callFetchMyResumes(page, pageSize);
      if (res?.data && Array.isArray(res.data.result)) return res.data;
      throw new ApiError(getErrorMessage(res, "Không tải được danh sách ứng tuyển."), Number(res?.statusCode) || 0);
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

/** Đã ứng tuyển việc này chưa (để đổi nút thành "Đã ứng tuyển") */
export const appliedQuery = (jobId: string) =>
  queryOptions({
    queryKey: ["me", "applied", jobId] as const,
    queryFn: async (): Promise<boolean> => {
      const res = await callFetchMyResumes(1, 1, jobId);
      return (res?.data?.meta?.total ?? 0) > 0;
    },
    staleTime: 0,
  });

/** CV đã dùng ở các lần nộp trước (để chọn lại khi ứng tuyển) */
export const myResumeHistoryQuery = () =>
  queryOptions({
    queryKey: ["me", "resume-history"] as const,
    queryFn: async (): Promise<IResume[]> => {
      const res = await callFetchResumeByUser();
      return Array.isArray(res?.data) ? res.data : [];
    },
    staleTime: 0,
  });

export const profileQuery = () =>
  queryOptions({
    queryKey: ["me", "profile"] as const,
    queryFn: async (): Promise<IUserProfile> => {
      const profile = await unwrap<IUserProfile>(callFetchProfile());
      if (!isDoc(profile)) throw new ApiError("Không tải được hồ sơ", 500);
      return profile;
    },
    staleTime: 0,
  });

export const errorMessage = (error: unknown, fallback = "Có lỗi xảy ra, vui lòng thử lại.") =>
  error instanceof Error && error.message ? error.message : fallback;

export const errorStatus = (error: unknown) => (error instanceof ApiError ? error.statusCode : 0);
