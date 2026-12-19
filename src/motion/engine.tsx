/**
 * "Động cơ" animation: GSAP + ScrollTrigger + useGSAP.
 * File này CHỈ được nạp bằng import() động (xem ./index.tsx) nên không nằm trong gói đầu.
 *
 * Quy ước (theo skill chính thức greensock/gsap-skills):
 *  - useGSAP + scope: selector chỉ khớp trong component, tự revert khi unmount / đổi deps
 *  - chỉ animate transform + opacity (autoAlpha); xong thì clearProps để CSS nhận lại
 *  - gsap.matchMedia(): người dùng bật "giảm chuyển động" => không tạo animation nào
 *  - callback chạy trễ (ScrollTrigger) bọc bằng contextSafe
 *  - thời lượng ngắn 0,2 - 0,4 giây
 */
import { useRef } from "react";
import type { RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);
gsap.defaults({ duration: 0.35, ease: "power2.out" });
// Thanh địa chỉ mobile ẩn/hiện làm đổi chiều cao viewport: không cần tính lại ScrollTrigger
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, useGSAP };

const MOTION_OK = "(prefers-reduced-motion: no-preference)";
/** Trả quyền điều khiển style lại cho CSS sau khi animate xong */
const CLEAR = "transform,opacity,visibility";

type Targets = gsap.TweenTarget;
type Safe = <T extends (...args: never[]) => unknown>(fn: T) => T;

export const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isMobile = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

// ---------------------------------------------------------------------------
// Chuyển trang (điều khiển trực tiếp từ khung layout)
// ---------------------------------------------------------------------------

/** Trang cũ mờ + trượt nhẹ lên. Promise xong khi tween kết thúc. */
export const pageExit = (el: Element): Promise<void> =>
  new Promise((resolve) => {
    gsap.to(el, { autoAlpha: 0, y: -8, duration: 0.18, ease: "power1.in", overwrite: true, onComplete: resolve });
  });

/** Trang mới hiện dần + trượt lên. */
export const pageEnter = (el: Element) =>
  gsap.fromTo(
    el,
    { autoAlpha: 0, y: 14 },
    { autoAlpha: 1, y: 0, duration: 0.32, ease: "power2.out", overwrite: true, clearProps: CLEAR }
  );

/** Hủy chuyển trang giữa chừng (người dùng bấm quay lại ngay) => hiện lại trang đang có. */
export const pageReset = (el: Element) =>
  gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.15, overwrite: true, clearProps: CLEAR });

// ---------------------------------------------------------------------------
// Preset dùng trong <Fx>
// ---------------------------------------------------------------------------

/** Danh sách hiện lần lượt (thẻ việc làm, công ty...). Tổng độ trễ tối đa 0,3 giây. */
const staggerIn = (targets: Targets, vars: gsap.TweenVars = {}) => {
  const els = gsap.utils.toArray<HTMLElement>(targets);
  if (!els.length) return null;
  return gsap.from(els, {
    autoAlpha: 0,
    y: 16,
    duration: 0.35,
    ease: "power2.out",
    stagger: { amount: Math.min(0.3, els.length * 0.04) },
    clearProps: CLEAR,
    ...vars,
  });
};

let layoutWatcher: ResizeObserver | null = null;
let refreshTimer: number | undefined;
/** Nội dung tải về làm trang dài ra => tính lại vị trí ScrollTrigger (gộp nhiều lần đổi thành 1) */
const watchLayout = () => {
  if (layoutWatcher || typeof ResizeObserver === "undefined") return;
  layoutWatcher = new ResizeObserver(() => {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
      if (ScrollTrigger.getAll().length) ScrollTrigger.refresh();
    }, 200);
  });
  layoutWatcher.observe(document.body);
};

/**
 * Hiện dần khi cuộn tới. KHÔNG ẩn phần tử đang nằm trong màn hình
 * (tránh nháy nội dung người dùng đang đọc) - chỉ áp dụng cho phần dưới màn hình.
 */
const reveal = (safe: Safe) => (targets: Targets, vars: gsap.TweenVars = {}) => {
  const all = gsap.utils.toArray<HTMLElement>(targets);
  const limit = window.innerHeight * 0.95;
  // đọc hết vị trí trước, rồi mới ghi style (tránh layout thrashing)
  const below = all.filter((el) => el.getBoundingClientRect().top > limit);
  if (!below.length) return;
  gsap.set(below, { autoAlpha: 0, y: 24 });
  ScrollTrigger.batch(below, {
    start: "top 92%",
    once: true,
    onEnter: safe((batch: Element[]) => {
      gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06, overwrite: true, clearProps: CLEAR, ...vars });
    }),
  });
  watchLayout();
};

/** Mở đầu khối hero: tiêu đề -> mô tả -> ô tìm kiếm -> từ khóa gợi ý */
const heroIntro = () => {
  const tl = gsap.timeline({ defaults: { duration: 0.4, ease: "power3.out", clearProps: CLEAR } });
  const has = (sel: string) => gsap.utils.toArray(sel).length > 0;
  if (has("[data-hero='title']")) tl.from("[data-hero='title']", { autoAlpha: 0, y: 24 });
  if (has("[data-hero='sub']")) tl.from("[data-hero='sub']", { autoAlpha: 0, y: 18 }, "<0.07");
  if (has("[data-hero='search']")) tl.from("[data-hero='search']", { autoAlpha: 0, y: 18, scale: 0.985 }, "<0.07");
  if (has("[data-hero='chip']")) tl.from("[data-hero='chip']", { autoAlpha: 0, y: 10, duration: 0.25, stagger: 0.03 }, "<0.1");
  return tl;
};

/** Thẻ đơn (form đăng nhập, kết quả...) hiện ra */
const cardIn = (targets: Targets, vars: gsap.TweenVars = {}) =>
  gsap.from(targets, { autoAlpha: 0, y: 18, scale: 0.985, duration: 0.35, clearProps: CLEAR, ...vars });

/** Nảy nhẹ (đã lưu việc, hoàn tất) */
const pop = (targets: Targets) =>
  gsap.fromTo(targets, { scale: 0.6 }, { scale: 1, duration: 0.4, ease: "back.out(3)", clearProps: "transform" });

/** Lắc ngang báo lỗi (sai mật khẩu, thiếu CV) */
const shake = (targets: Targets) =>
  gsap.fromTo(
    targets,
    { x: 0 },
    { keyframes: { x: [-8, 8, -6, 6, -3, 3, 0] }, duration: 0.4, ease: "none", clearProps: "transform" }
  );

/** Thanh nổi dưới màn hình trượt lên */
const slideUp = (targets: Targets, vars: gsap.TweenVars = {}) =>
  gsap.from(targets, { yPercent: 100, duration: 0.35, ease: "power3.out", clearProps: "transform", ...vars });

/** Mục menu trượt vào lần lượt (drawer mobile) */
const slideInList = (targets: Targets) =>
  gsap.from(targets, { autoAlpha: 0, x: 20, duration: 0.25, stagger: 0.03, clearProps: CLEAR });

/**
 * Ẩn header khi cuộn xuống, hiện lại khi cuộn lên (chỉ trên mobile để nhường chỗ cho nội dung).
 */
const autoHideOnScroll = (safe: Safe) => (target: Element) => {
  let hidden = false;
  const set = safe((next: boolean) => {
    hidden = next;
    gsap.to(target, { yPercent: next ? -100 : 0, duration: 0.25, ease: "power2.out", overwrite: true });
  });
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => {
      const want = isMobile() && self.direction === 1 && self.scroll() > 160;
      if (want !== hidden) set(want);
    },
  });
};

const makeApi = (safe: Safe) => ({
  gsap,
  ScrollTrigger,
  safe,
  isMobile,
  staggerIn,
  reveal: reveal(safe),
  heroIntro,
  cardIn,
  pop,
  shake,
  slideUp,
  slideInList,
  autoHideOnScroll: autoHideOnScroll(safe),
});

export type MotionApi = ReturnType<typeof makeApi>;

export interface FxInfo {
  /** Lần chạy lúc component mount (deps chưa đổi) */
  mount: boolean;
  /**
   * Engine tới sau khi nội dung đã vẽ xong (lần tải trang đầu).
   * Animation "xuất hiện" phải bỏ qua để không làm nháy nội dung đang hiển thị.
   */
  late: boolean;
  /** true = được phép chạy animation xuất hiện */
  canIntro: boolean;
}

export type FxEffect = (m: MotionApi, info: FxInfo) => void | (() => void);

interface RunnerProps {
  effect: FxEffect;
  scope?: RefObject<Element | null>;
  deps: unknown[];
  late: boolean;
}

/** Chạy 1 hiệu ứng trong useGSAP (có scope, tự dọn). Render null. */
export function FxRunner({ effect, scope, deps, late }: RunnerProps) {
  const prevDeps = useRef<unknown[] | null>(null);
  const fn = useRef(effect);
  fn.current = effect;

  useGSAP(
    (_context, contextSafe) => {
      const prev = prevDeps.current;
      // So sánh deps thay vì đếm số lần chạy: StrictMode chạy effect 2 lần lúc mount
      const changed = !!prev && (prev.length !== deps.length || deps.some((d, i) => !Object.is(d, prev[i])));
      prevDeps.current = deps;
      const mount = !changed;
      const info: FxInfo = { mount, late: late && mount, canIntro: !(late && mount) };
      const safe = contextSafe as Safe;
      let cancelled = false;
      /**
       * <Fx> thường nằm BÊN TRONG phần tử scope. React chạy layout effect của component con trước khi
       * gắn ref cho phần tử cha, nên tại đây scope.current có thể chưa có. Lùi lại 1 microtask:
       * lúc đó mọi ref của lần render này đã gắn xong, và vẫn TRƯỚC khi trình duyệt vẽ (không nháy).
       * Bọc bằng contextSafe để animation tạo ra vẫn thuộc context và được revert khi unmount / đổi deps.
       */
      const start = safe(() => {
        if (cancelled) return;
        // matchMedia tự revert khi context của useGSAP revert
        const mm = gsap.matchMedia(scope);
        mm.add(MOTION_OK, () => fn.current(makeApi(safe), info));
      });
      queueMicrotask(start);
      return () => {
        cancelled = true;
      };
    },
    { scope, dependencies: deps, revertOnUpdate: true }
  );
  return null;
}
