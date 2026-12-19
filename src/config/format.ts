import dayjs from "dayjs";
import "dayjs/locale/vi";
import relativeTime from "dayjs/plugin/relativeTime";
import { convertSlug } from "./utils";
import type { IJob } from "@/types/backend";

dayjs.extend(relativeTime);
dayjs.locale("vi");

export { dayjs };

export const formatNumber = (n?: number | null) =>
  typeof n === "number" && Number.isFinite(n) ? n.toLocaleString("vi-VN") : "";

const toMillion = (n: number) => {
  const m = n / 1_000_000;
  return Number.isInteger(m) ? `${m}` : m.toFixed(1).replace(".", ",");
};

/** Hiển thị lương: "Thỏa thuận" | "10 - 15 triệu" | "Tới 20 triệu" | "Từ 10 triệu" | "12.000.000 đ" */
export const formatSalary = (job?: Pick<IJob, "salary" | "salaryMin" | "salaryMax" | "salaryNegotiable"> | null) => {
  if (!job) return "Thỏa thuận";
  const { salaryMin, salaryMax, salary, salaryNegotiable } = job;
  if (salaryNegotiable) return "Thỏa thuận";
  if (salaryMin && salaryMax) return `${toMillion(salaryMin)} - ${toMillion(salaryMax)} triệu`;
  if (salaryMax) return `Tới ${toMillion(salaryMax)} triệu`;
  if (salaryMin) return `Từ ${toMillion(salaryMin)} triệu`;
  if (salary && salary > 0) return `${formatNumber(salary)} đ`;
  return "Thỏa thuận";
};

/** "3 ngày trước". Ngày ở tương lai (đồng hồ lệch, dữ liệu nhập tay) thì ghi "Vừa cập nhật". */
export const timeAgo = (d?: string | Date | null) => {
  if (!d) return "";
  const t = dayjs(d);
  if (!t.isValid()) return "";
  return t.isAfter(dayjs()) ? "Vừa cập nhật" : t.fromNow();
};
export const formatDate = (d?: string | Date | null) => (d ? dayjs(d).format("DD/MM/YYYY") : "");

export const isExpired = (job?: Pick<IJob, "endDate" | "isActive"> | null) =>
  !!job && (job.isActive === false || (!!job.endDate && dayjs(job.endDate).isBefore(dayjs(), "day")));

const OBJECT_ID = /([a-f0-9]{24})$/i;

/** "/viec-lam/lap-trinh-vien-react-<id>" */
export const jobPath = (job: Pick<IJob, "_id" | "name" | "slug">) =>
  `/viec-lam/${job.slug || convertSlug(job.name || "viec-lam")}-${job._id}`;

export const companyPath = (c: { _id?: string; name?: string }) =>
  `/cong-ty/${convertSlug(c.name || "cong-ty")}-${c._id}`;

/** Lấy id (ObjectId 24 ký tự) ở cuối slug */
export const idFromSlug = (slug?: string | null) => {
  if (!slug) return null;
  const m = slug.match(OBJECT_ID);
  return m ? m[1] : null;
};

export const stripHtml = (html?: string) =>
  (html ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Dùng cho Form.Item normalize: bỏ khoảng trắng đầu / cuối (email dán vào hay dính dấu cách) */
export const trimValue = (v: unknown) => (typeof v === "string" ? v.trim() : v);
