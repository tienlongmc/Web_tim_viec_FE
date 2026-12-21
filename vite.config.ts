/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import dns from "dns";
import { visualizer } from "rollup-plugin-visualizer";
import { BRAND_DEFAULTS, brandCssVars, brandLogoSvg, brandPalette } from "./src/config/brand-defaults";

// chạy trên "localhost" thay vì 127.0.0.1
dns.setDefaultResultOrder("verbatim");

const DEFAULT_PORT = 3000;

const toPort = (value: string | undefined) => {
  const port = Number.parseInt(value ?? "", 10);
  return Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT;
};

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const originOf = (url: string) => {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
};

/** Kiểm tra cấu hình bắt buộc. Trả về danh sách lỗi (rỗng = hợp lệ). */
const checkEnv = (env: Record<string, string>) => {
  const errors: string[] = [];
  const backend = (env.VITE_BACKEND_URL ?? "").trim();
  if (!backend) errors.push("Thiếu VITE_BACKEND_URL");
  else if (backend !== "same-origin" && backend !== "/" && !/^https?:\/\/[^\s/]+/i.test(backend))
    errors.push('VITE_BACKEND_URL phải bắt đầu bằng http:// hoặc https:// (hoặc "same-origin")');
  return errors;
};

/**
 * - Điền tên thương hiệu vào index.html (title, Open Graph) từ biến môi trường
 * - Bản build: thêm Content-Security-Policy (chặn script lạ, chỉ cho gọi API tới backend đã cấu hình)
 * - Sinh manifest.webmanifest (cài web lên màn hình chính điện thoại)
 * - Màu chủ đạo: chèn biến CSS (--brand...) vào <head>, sinh logo.svg (favicon + logo ô vuông) theo màu đó
 */
const siteHtml = (env: Record<string, string>): Plugin => {
  const name = env.VITE_APP_NAME?.trim() || BRAND_DEFAULTS.name;
  const tagline = env.VITE_APP_TAGLINE?.trim() || BRAND_DEFAULTS.tagline;
  const colors = brandPalette(env.VITE_APP_PRIMARY_COLOR);
  const logoSvg = brandLogoSvg(colors.primary);
  const siteUrl = (env.VITE_FRONTEND_URL ?? "").trim().replace(/\/+$/, "");
  const backend = originOf((env.VITE_BACKEND_URL ?? "").trim());
  const hasStream = !!env.VITE_STREAM_KEY?.trim();
  let isBuild = false;

  const manifest = JSON.stringify({
    name,
    short_name: name.slice(0, 12),
    description: tagline,
    lang: "vi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f5f5",
    theme_color: colors.primary,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  });

  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    // Ant Design chèn <style> lúc chạy nên cần 'unsafe-inline' cho style
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https: ${backend}`.trim(),
    "font-src 'self' data:",
    // Stream (chat/video) dùng nhiều máy chủ con => chỉ mở https/wss khi có bật chat
    `connect-src 'self' ${backend}${hasStream ? " https: wss:" : ""}`.trim(),
    "media-src 'self' blob: https:",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  return {
    name: "site-html",
    config(_, { command }) {
      isBuild = command === "build";
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const out = html
          .replace(/%APP_NAME%/g, escapeHtml(name))
          .replace(/%APP_TAGLINE%/g, escapeHtml(tagline))
          .replace(/%APP_URL%/g, escapeHtml(siteUrl))
          .replace(/%APP_PRIMARY%/g, colors.primary);
        const tags: { tag: string; attrs?: Record<string, string>; children?: string; injectTo: "head" | "head-prepend" }[] = [
          // Biến màu thương hiệu: có ngay từ khung chờ đầu tiên, trước khi JS tải
          { tag: "style", children: brandCssVars(colors), injectTo: "head-prepend" },
        ];
        if (isBuild) tags.push({ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: csp }, injectTo: "head-prepend" });
        if (backend) tags.push({ tag: "link", attrs: { rel: "preconnect", href: backend, crossorigin: "use-credentials" }, injectTo: "head" });
        return { html: out, tags };
      },
    },
    configureServer(server) {
      server.middlewares.use("/manifest.webmanifest", (_req, res) => {
        res.setHeader("Content-Type", "application/manifest+json");
        res.end(manifest);
      });
      server.middlewares.use("/logo.svg", (_req, res) => {
        res.setHeader("Content-Type", "image/svg+xml");
        res.end(logoSvg);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: manifest });
      this.emitFile({ type: "asset", fileName: "logo.svg", source: logoSvg });
    },
  };
};

/**
 * Chỉ tách thủ công những thư viện KHÔNG kéo theo phụ thuộc dùng chung:
 *  - vendor-react: React + router (ít đổi => trình duyệt cache lâu)
 *  - vendor-gsap: GSAP (chỉ nạp bằng import() động)
 * Stream (chat/video), Quill, Pro Components KHÔNG đặt ở đây: Rollup gom cả phụ thuộc tĩnh
 * của manual chunk vào cùng chunk, nếu ép tên thì gói đầu sẽ phải tải luôn các chunk đó.
 * Để mặc định, chúng tự nằm trong chunk của trang dùng tới (chat, gọi video, soạn tin).
 */
const vendorChunk = (id: string): string | undefined => {
  if (!id.includes("node_modules")) return undefined;
  if (/node_modules[\\/](gsap|@gsap)[\\/]/.test(id)) return "vendor-gsap";
  if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/.test(id)) return "vendor-react";
  return undefined;
};

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const isTest = mode === "test" || !!process.env.VITEST;
  const errors = isTest ? [] : checkEnv(env);
  if (errors.length) {
    const msg = `[env] ${errors.join("; ")}. Xem file .env.example`;
    // Build mà thiếu cấu hình => dừng hẳn, không tạo ra bản chạy sai địa chỉ API
    if (command === "build") throw new Error(msg);
    // eslint-disable-next-line no-console
    console.warn(`\n⚠️  ${msg}\n`);
  }

  // Chế độ cùng origin (VITE_BACKEND_URL=same-origin): khi chạy dev / preview, chuyển tiếp /api và /images
  // về backend ở DEV_PROXY_TARGET. Cookie đăng nhập thành first-party, backend không cần bật CORS.
  const proxyTarget = (env.DEV_PROXY_TARGET ?? "").trim().replace(/\/+$/, "");
  const proxy = proxyTarget
    ? { "/api": { target: proxyTarget, changeOrigin: true }, "/images": { target: proxyTarget, changeOrigin: true } }
    : undefined;

  return {
    plugins: [
      // Khi chạy test, esbuild tự biên dịch TSX (plugin React chèn mã Fast Refresh chỉ dành cho trình duyệt)
      ...(isTest ? [] : [react()]),
      siteHtml(env),
      // `npm run analyze`: xuất dist/stats.html xem thư viện nào chiếm dung lượng
      ...(process.env.ANALYZE ? [visualizer({ filename: "dist/stats.html", gzipSize: true, template: process.env.ANALYZE === "json" ? "raw-data" : "treemap" }) as Plugin] : []),
    ],
    esbuild: {
      legalComments: "none",
      drop: command === "build" ? ["debugger"] : [],
      pure: command === "build" ? ["console.log", "console.debug", "console.info"] : [],
    },
    server: {
      port: toPort(env.PORT),
      proxy,
    },
    preview: {
      port: toPort(env.PORT),
      proxy,
    },
    build: {
      target: "es2020",
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: { manualChunks: vendorChunk },
        onwarn(warning, warn) {
          // antd dùng chỉ thị "use client" (vô hại với SPA)
          if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
          warn(warning);
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src/"),
        components: `${path.resolve(__dirname, "./src/components/")}`,
        styles: `${path.resolve(__dirname, "./src/styles/")}`,
        config: `${path.resolve(__dirname, "./src/config/")}`,
        pages: `${path.resolve(__dirname, "./src/pages/")}`,
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      css: false,
      // Ant Design trong jsdom khá chậm: test có nhiều thao tác cần nhiều thời gian hơn mặc định 5 giây
      testTimeout: 30000,
      env: { VITE_BACKEND_URL: "http://api.test", VITE_FRONTEND_URL: "http://localhost:3000" },
    },
  };
});
