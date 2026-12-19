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

/** Tham số gọi danh sách việc (bộ lọc + giới hạn theo công ty) */
export interface IJobListParams extends IJobFilter {
  companyId?: string;
}

export const DEFAULT_SORT = "-updatedAt";
export const DEFAULT_PAGE_SIZE = 12;

const list = (v: string | null) =>
  v
    ? v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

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

/** Bộ lọc -> chuỗi query của URL trang (bỏ giá trị rỗng / mặc định để URL gọn) */
export const filterToSearch = (f: IJobFilter): string => {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  const arr = (k: string, v?: string[]) => {
    if (v && v.length) sp.set(k, v.join(","));
  };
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
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;

const isValidRegex = (source: string) => {
  try {
    new RegExp(source);
    return true;
  } catch {
    return false;
  }
};

/**
 * Điều kiện "trường chứa từ khóa" theo cú pháp aqp: field=/từ khóa/i
 *
 *  - Backend mới tự escape phần giữa 2 dấu "/" => frontend KHÔNG escape (escape 2 lần sẽ không khớp).
 *    Nhưng aqp vẫn phải dựng được RegExp từ chuỗi gửi lên: nếu chuỗi không phải regex hợp lệ
 *    (ví dụ "C++", "(abc") thì bỏ ký tự đặc biệt đi.
 *  - Backend cũ dùng thẳng regex => frontend phải escape ký tự đặc biệt.
 */
const containsSource = (keyword: string, v2: boolean) => {
  const raw = String(keyword).trim();
  if (v2) return isValidRegex(raw) ? raw : raw.replace(REGEX_SPECIAL, " ").trim();
  return raw.replace(REGEX_SPECIAL, "\\$&");
};

export const containsParam = (field: string, keyword: string, v2: boolean) => `${field}=/${enc(containsSource(keyword, v2))}/i`;

/** Như containsParam nhưng chỉ trả phần giá trị "/từ khóa/i" CHƯA mã hóa URL (cho nơi tự ghép query bằng stringifyQuery) */
export const containsValue = (keyword: string, v2: boolean) => `/${containsSource(keyword, v2)}/i`;

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Bộ lọc -> query string cho GET /api/v1/jobs (api-query-params ở backend).
 *
 * Backend mới (v2): q (tên / kỹ năng / công ty), skills, location, category, level, workType,
 *   salary>=a&salary<=b, salaryNegotiable, experience>=n&experience<=m, company._id, sort, current, pageSize.
 *   Backend tự ẩn tin đã đóng / hết hạn với khách.
 * Backend cũ: không có q và các trường mới => tìm theo tên bằng name=/.../i, bỏ các bộ lọc
 *   ngành nghề / hình thức / kinh nghiệm / thỏa thuận, và tự thêm điều kiện chỉ lấy tin đang mở, còn hạn.
 */
export const buildJobQuery = (f: IJobListParams, v2: boolean): string => {
  const parts: string[] = [`current=${f.page ?? 1}`, `pageSize=${f.pageSize ?? DEFAULT_PAGE_SIZE}`];
  const inList = (key: string, v?: string[]) => {
    if (v && v.length) parts.push(`${key}=${v.map(enc).join(",")}`);
  };

  if (f.q) parts.push(v2 ? `q=${enc(f.q)}` : containsParam("name", f.q, false));
  inList("skills", f.skills);
  if (f.loc?.length) inList("location", expandLocations(f.loc));
  inList("level", f.level);
  if (f.companyId) parts.push(`company._id=${enc(f.companyId)}`);

  const salary = SALARY_RANGES.find((s) => s.value === f.salary);
  if (salary?.min !== undefined) parts.push(`salary>=${salary.min}`);
  if (salary?.max !== undefined) parts.push(`salary<=${salary.max}`);

  if (v2) {
    inList("category", f.cat);
    inList("workType", f.type);
    if (f.salary === "negotiable") parts.push("salaryNegotiable=true");
    const exp = EXPERIENCES.find((x) => x.value === f.exp);
    if (exp?.min !== undefined) parts.push(`experience>=${exp.min}`);
    if (exp?.max !== undefined) parts.push(`experience<=${exp.max}`);
  } else {
    parts.push("isActive=true", `endDate>=${today()}`);
  }

  parts.push(`sort=${f.sort || DEFAULT_SORT}`);
  return parts.join("&");
};

/** Số nhóm bộ lọc đang bật (v2=false: không tính các bộ lọc backend cũ không hỗ trợ) */
export const countActiveFilters = (f: IJobFilter, v2 = true) => {
  const lists = v2 ? [f.loc, f.cat, f.skills, f.level, f.type] : [f.loc, f.skills, f.level];
  const salary = f.salary && (v2 || f.salary !== "negotiable") ? 1 : 0;
  return lists.reduce((n, v) => n + (v?.length ? 1 : 0), 0) + salary + (v2 && f.exp ? 1 : 0);
};
