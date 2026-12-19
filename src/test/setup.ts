import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { queryClient } from "@/config/query-client";

// Trong test không tự thử lại khi API lỗi (app thật thử lại 1 lần sau ~1 giây)
queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });

/**
 * Môi trường test (jsdom): bổ sung các API trình duyệt mà Ant Design / GSAP cần.
 * Coi như người dùng bật "giảm chuyển động" để mọi hiệu ứng chạy tức thì => test ổn định.
 */
const makeMql = (query: string): MediaQueryList =>
  ({
    matches: /prefers-reduced-motion:\s*reduce/.test(query),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }) as unknown as MediaQueryList;

Object.defineProperty(window, "matchMedia", { writable: true, configurable: true, value: (q: string) => makeMql(q) });

class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
vi.stubGlobal("ResizeObserver", ObserverStub);
vi.stubGlobal("IntersectionObserver", ObserverStub);
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
// jsdom chưa hỗ trợ getComputedStyle với pseudo-element (Ant Design Modal có gọi)
const realGetComputedStyle = window.getComputedStyle.bind(window);
window.getComputedStyle = ((elt: Element) => realGetComputedStyle(elt)) as typeof window.getComputedStyle;
Element.prototype.scrollIntoView = vi.fn();

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  queryClient.clear();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
