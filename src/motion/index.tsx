/**
 * Cổng vào animation, AN TOÀN cho gói đầu: file này không import gsap.
 * GSAP nằm trong ./engine, được nạp bằng import() động sau lần vẽ đầu tiên
 * (lúc trình duyệt rảnh) => trang đầu hiện nhanh, các lần chuyển trang sau có animation.
 *
 * Cách dùng trong component:
 *   const ref = useRef<HTMLDivElement>(null);
 *   <div ref={ref}> ... </div>
 *   <Fx scope={ref} deps={[key]}>{(m, info) => { if (info.canIntro) m.staggerIn(".item"); }}</Fx>
 */
import { useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";
import type { FxEffect } from "./engine";

export type { FxEffect, FxInfo, MotionApi } from "./engine";

type Engine = typeof import("./engine");

let engine: Engine | null = null;
let pending: Promise<Engine | null> | null = null;
const listeners = new Set<() => void>();

export const getEngine = () => engine;

/** Nạp engine (1 lần). Lỗi mạng => trả null, app vẫn chạy bình thường không animation. */
export const loadMotion = (): Promise<Engine | null> => {
  if (!pending) {
    pending = import("./engine")
      .then((m) => {
        engine = m;
        listeners.forEach((l) => l());
        return m;
      })
      .catch(() => {
        pending = null;
        return null;
      });
  }
  return pending;
};

/** Hẹn nạp engine khi trình duyệt rảnh, hoặc ngay khi người dùng chạm lần đầu. */
export const scheduleMotionLoad = () => {
  if (typeof window === "undefined") return;
  const start = () => {
    window.removeEventListener("pointerdown", start);
    window.removeEventListener("keydown", start);
    void loadMotion();
  };
  window.addEventListener("pointerdown", start, { once: true, passive: true });
  window.addEventListener("keydown", start, { once: true });
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(start, { timeout: 1500 });
  else window.setTimeout(start, 400);
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useEngine = () => useSyncExternalStore(subscribe, getEngine, () => null);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface FxProps {
  /** Hiệu ứng, chạy bên trong useGSAP (selector đã giới hạn trong scope) */
  children: FxEffect;
  scope?: RefObject<Element | null>;
  /** Chạy lại (sau khi revert) khi các giá trị này đổi */
  deps?: unknown[];
}

const NO_DEPS: unknown[] = [];

/** Gắn hiệu ứng GSAP vào 1 vùng DOM. Engine chưa nạp => không làm gì (nội dung hiện bình thường). */
export function Fx({ children, scope, deps = NO_DEPS }: FxProps) {
  const eng = useEngine();
  // Engine đã sẵn lúc component này mount chưa? Chưa => nội dung đã được vẽ trước, đánh dấu "late"
  const [readyAtMount] = useState(() => engine !== null);
  if (!eng) return null;
  return <eng.FxRunner effect={children} scope={scope} deps={deps} late={!readyAtMount} />;
}
