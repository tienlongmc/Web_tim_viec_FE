/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL: string;
  readonly VITE_FRONTEND_URL?: string;
  readonly VITE_STREAM_KEY?: string;
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_TAGLINE?: string;
  readonly VITE_APP_CONTACT_EMAIL?: string;
  readonly VITE_APP_LOGO?: string;
  /** Màu chủ đạo (#rrggbb), mặc định ở src/config/brand-defaults.ts */
  readonly VITE_APP_PRIMARY_COLOR?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
