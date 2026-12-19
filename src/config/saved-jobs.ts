import { callFetchSavedJobIds, callFetchSavedJobs, callSaveJob, callUnsaveJob } from "./api";
import { getErrorMessage, isOk } from "./axios-customize";
import { ensureCaps } from "./backend";
import type { IJob } from "@/types/backend";

/**
 * Việc đã lưu.
 *  - Backend mới: lưu trên máy chủ (GET/POST/DELETE /users/saved-jobs), dùng được trên mọi thiết bị.
 *  - Backend cũ (chưa có API này): giảm cấp êm - lưu danh sách id ngay trên trình duyệt này,
 *    tách theo tài khoản. Khi backend được nâng cấp, danh sách này tự chuyển lên máy chủ.
 */
const LOCAL_LIMIT = 200;
const keyOf = (userId: string) => `saved_job_ids:${userId}`;

export const readLocalSaved = (userId: string): string[] => {
  try {
    const raw = window.localStorage.getItem(keyOf(userId));
    const ids = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

const writeLocalSaved = (userId: string, ids: string[]) => {
  try {
    if (ids.length) window.localStorage.setItem(keyOf(userId), JSON.stringify(ids.slice(0, LOCAL_LIMIT)));
    else window.localStorage.removeItem(keyOf(userId));
  } catch {
    /* trình duyệt chặn storage: bỏ qua */
  }
};

/** Đưa các việc đã lưu trên trình duyệt (thời backend cũ) lên máy chủ, làm 1 lần */
const migrateLocalToServer = async (userId: string) => {
  const local = readLocalSaved(userId);
  if (!local.length) return;
  for (const id of [...local].reverse()) {
    const res = await callSaveJob(id);
    const code = Number(res?.statusCode);
    // lỗi mạng / máy chủ: để lần sau thử lại; việc đã bị xóa (404) thì bỏ qua
    if (!isOk(res) && code !== 409 && code !== 404 && code !== 400) return;
  }
  writeLocalSaved(userId, []);
};

/** Danh sách id việc đã lưu (để tô nút trái tim) */
export const fetchSavedJobIds = async (userId: string): Promise<string[]> => {
  const { v2 } = await ensureCaps();
  if (!v2) return readLocalSaved(userId);
  await migrateLocalToServer(userId);
  const res = await callFetchSavedJobIds();
  if (Array.isArray(res?.data)) return res.data.map(String);
  const list = await callFetchSavedJobs(1, 100);
  return (list?.data?.result ?? []).map((j: IJob) => String(j._id)).filter(Boolean);
};

export type ToggleResult = { ok: true; saved: boolean } | { ok: false; message: string };

/** Lưu (saved=false -> true) hoặc bỏ lưu */
export const toggleSavedJob = async (userId: string, jobId: string, saved: boolean): Promise<ToggleResult> => {
  const { v2 } = await ensureCaps();
  if (!v2) {
    const ids = readLocalSaved(userId).filter((x) => x !== jobId);
    writeLocalSaved(userId, saved ? ids : [jobId, ...ids]);
    return { ok: true, saved: !saved };
  }
  const res = saved ? await callUnsaveJob(jobId) : await callSaveJob(jobId);
  // 409 = đã lưu từ trước (coi như thành công)
  if (isOk(res) || (!saved && Number(res?.statusCode) === 409)) return { ok: true, saved: !saved };
  return { ok: false, message: getErrorMessage(res, "Không lưu được việc làm, vui lòng thử lại.") };
};
