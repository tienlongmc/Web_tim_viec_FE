/**
 * Sinh dist/sitemap.xml và dist/robots.txt sau khi build (npm run build tự gọi).
 *
 * - Trang tĩnh + mọi tin tuyển dụng đang mở + mọi công ty, lấy từ API backend.
 * - Cần VITE_FRONTEND_URL (tên miền thật của web) và VITE_BACKEND_URL.
 * - API không gọi được => vẫn ghi sitemap với các trang tĩnh và KHÔNG làm hỏng build.
 *   Thêm cờ --strict nếu muốn build dừng khi không lấy được dữ liệu.
 *
 * Lưu ý: sitemap chỉ mới tại thời điểm build. Nên build lại định kỳ (cron / deploy hook)
 * hoặc để backend phục vụ sitemap động (xem GO-LIVE-FE-REPORT.md).
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnv } from "vite";

const STRICT = process.argv.includes("--strict");
const DIST = resolve(process.cwd(), "dist");
const MAX_URLS = 45000; // giới hạn của 1 file sitemap là 50.000
const PAGE_SIZE = 100;
const TIMEOUT_MS = 15000;

const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const trim = (v) => (v ?? "").trim().replace(/\/+$/, "");
const site = trim(env.VITE_FRONTEND_URL);
const rawBackend = (env.VITE_BACKEND_URL ?? "").trim();
// Node phân giải "localhost" ra IPv6 trước, backend dev thường chỉ nghe IPv4 => dùng 127.0.0.1 khi gọi từ script
const api = (rawBackend === "same-origin" || rawBackend === "/" ? site : trim(rawBackend)).replace("//localhost", "//127.0.0.1");

const log = (m) => console.log(`[sitemap] ${m}`);

// Phải khớp với convertSlug() trong src/config/utils.ts
const slugify = (input) =>
  String(input ?? "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const getJson = async (url) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
};

/** Lấy hết các trang của 1 danh sách ({data: {meta, result}}) */
const fetchAll = async (path, extra = "") => {
  const out = [];
  for (let page = 1; out.length < MAX_URLS; page++) {
    const body = await getJson(`${api}/api/v1/${path}?current=${page}&pageSize=${PAGE_SIZE}&sort=-updatedAt${extra}`);
    const result = body?.data?.result ?? [];
    out.push(...result);
    const pages = body?.data?.meta?.pages ?? 1;
    if (!result.length || page >= pages) break;
  }
  return out;
};

const STATIC = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/viec-lam", changefreq: "hourly", priority: "0.9" },
  { path: "/cong-ty", changefreq: "daily", priority: "0.7" },
  { path: "/gioi-thieu", changefreq: "monthly", priority: "0.3" },
  { path: "/lien-he", changefreq: "monthly", priority: "0.3" },
  { path: "/dieu-khoan", changefreq: "yearly", priority: "0.2" },
  { path: "/chinh-sach-bao-mat", changefreq: "yearly", priority: "0.2" },
];

const main = async () => {
  if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true });
  if (!site) {
    log("Bỏ qua: chưa đặt VITE_FRONTEND_URL (tên miền thật của web).");
    return;
  }

  const urls = [...STATIC];
  let failed = false;
  if (!api) {
    log("Thiếu VITE_BACKEND_URL: chỉ ghi các trang tĩnh.");
    failed = true;
  } else {
    try {
      const jobs = await fetchAll("jobs", "&fields=name,slug,updatedAt");
      jobs.forEach((j) => {
        if (!j?._id) return;
        urls.push({ path: `/viec-lam/${j.slug || slugify(j.name) || "viec-lam"}-${j._id}`, lastmod: j.updatedAt, changefreq: "daily", priority: "0.8" });
      });
      const companies = await fetchAll("companies", "&fields=name,updatedAt");
      companies.forEach((c) => {
        if (!c?._id) return;
        urls.push({ path: `/cong-ty/${slugify(c.name) || "cong-ty"}-${c._id}`, lastmod: c.updatedAt, changefreq: "weekly", priority: "0.6" });
      });
      log(`${jobs.length} việc làm, ${companies.length} công ty.`);
    } catch (err) {
      failed = true;
      log(`Không lấy được dữ liệu từ ${api}: ${err?.message ?? err}. Chỉ ghi các trang tĩnh.`);
    }
  }

  const body = urls
    .slice(0, MAX_URLS)
    .map((u) => {
      const lastmod = u.lastmod && !Number.isNaN(Date.parse(u.lastmod)) ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : "";
      return `  <url><loc>${xml(site + u.path)}</loc>${lastmod}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`;
    })
    .join("\n");
  writeFileSync(resolve(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);

  // robots.txt: giữ các dòng trong public/robots.txt (bỏ chú thích), thêm địa chỉ sitemap
  const baseFile = resolve(process.cwd(), "public", "robots.txt");
  const base = existsSync(baseFile)
    ? readFileSync(baseFile, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#")).join("\n")
    : "User-agent: *\nAllow: /";
  writeFileSync(resolve(DIST, "robots.txt"), `${base}\n\nSitemap: ${site}/sitemap.xml\n`);
  log(`Đã ghi dist/sitemap.xml (${Math.min(urls.length, MAX_URLS)} URL) và dist/robots.txt.`);

  if (failed && STRICT) process.exit(1);
};

main().catch((err) => {
  log(`Lỗi: ${err?.message ?? err}`);
  process.exit(STRICT ? 1 : 0);
});
