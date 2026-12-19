import { EXPERIENCES, SALARY_RANGES, expandLocations } from "./job-options";

/** Trạng thái bộ lọc tìm việc, đồng bộ với URL (?q=&loc=&cat=...) */
export interface IJobFilter {
  q?: string;
  loc?: string[];
  cat?: string[];
  skills?: string[];
  level?: string[];
  type?: string[];
  salary?: string;
  exp?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export const DEFAULT_SORT = "-updatedAt";
export const DEFAULT_PAGE_SIZE = 12;

const list = (v: string | null) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

/** URLSearchParams -> bộ lọc */
export const parseFilter = (sp: URLSearchParams): IJobFilter => {
  const page = Number.parseInt(sp.get("page") ?? "1", 10);
  return {
    q: sp.get("q")?.trim() || undefined,
    loc: list(sp.get("loc")),
    cat: list(sp.get("cat")),
    skills: list(sp.get("skills")),
    level: list(sp.get("level")),
    type: list(sp.get("type")),
    salary: sp.get("salary") || undefined,
    exp: sp.get("exp") || undefined,
    sort: sp.get("sort") || undefined,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
};

/** Bộ lọc -> URLSearchParams (bỏ giá trị rỗng/mặc định để URL gọn) */
export const filterToSearch = (f: IJobFilter): string => {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  const arr = (k: string, v?: string[]) => v && v.length && sp.set(k, v.join(","));
  arr("loc", f.loc);
  arr("cat", f.cat);
  arr("skills", f.skills);
  arr("level", f.level);
  arr("type", f.type);
  if (f.salary) sp.set("salary", f.salary);
  if (f.exp) sp.set("exp", f.exp);
  if (f.sort && f.sort !== DEFAULT_SORT) sp.set("sort", f.sort);
  if (f.page && f.page > 1) sp.set("page", String(f.page));
  return sp.toString();
};

const enc = encodeURIComponent;
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\/]/g, "\$&");

/**
 * Bộ lọc -> query string cho GET /api/v1/jobs (api-query-params ở BE).
 * Hợp đồng với BE: q, skills (in), location (in), category, level, workType,
 * salary>=a&salary<=b, salaryNegotiable, experience>=n, sort, current, pageSize.
 */
export const buildJobQuery = (f: IJobFilter): string => {
  const parts: string[] = [
    `current=${f.page ?? 1}`,
    `pageSize=${f.pageSize ?? DEFAULT_PAGE_SIZE}`,
  ];
  if (f.q) parts.push(`q=${enc(f.q)}`);
  const inList = (key: string, v?: string[]) => v && v.length && parts.push(`${key}=${v.map(enc).join(",")}`);
  inList("skills", f.skills);
  if (f.loc?.length) inList("location", expandLocations(f.loc));
  inList("category", f.cat);
  inList("level", f.level);
  inList("workType", f.type);

  if (f.salary) {
    if (f.salary === "negotiable") parts.push("salaryNegotiable=true");
    const r = SALARY_RANGES.find((s) => s.value === f.salary);
    if (r?.min !== undefined) parts.push(`salary>=${r.min}`);
    if (r?.max !== undefined) parts.push(`salary<=${r.max}`);
  }
  if (f.exp) {
    const e = EXPERIENCES.find((x) => x.value === f.exp);
    if (e?.min !== undefined) parts.push(`experience>=${e.min}`);
    if (e?.max !== undefined) parts.push(`experience<=${e.max}`);
  }
  parts.push(`sort=${f.sort || DEFAULT_SORT}`);
  return parts.join("&");
};

/** Query gợi ý dự phòng khi BE chưa có /jobs/suggest */
export const buildSuggestFallbackQuery = (q: string) =>
  `current=1&pageSize=8&name=/${enc(escapeRegex(q))}/i&sort=-updatedAt`;

export const countActiveFilters = (f: IJobFilter) =>
  [f.loc, f.cat, f.skills, f.level, f.type].reduce((n, v) => n + (v?.length ? 1 : 0), 0) +
  (f.salary ? 1 : 0) +
  (f.exp ? 1 : 0);
