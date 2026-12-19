import DOMPurify from "dompurify";
import parse from "html-react-parser";
import { useMemo } from "react";

/** Làm sạch HTML từ server (mô tả job/công ty soạn bằng Quill) trước khi hiển thị. */
export const sanitizeHtml = (html?: string | null): string => {
  if (!html) return "";
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "script", "iframe", "form", "input", "button", "object", "embed"],
    FORBID_ATTR: ["style", "onerror", "onload", "onclick"],
  });
};

// Link ra ngoài mở tab mới, chặn lộ window.opener
let hooked = false;
const ensureHooks = () => {
  if (hooked || typeof window === "undefined") return;
  hooked = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.getAttribute("href")) {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer nofollow");
    }
  });
};

const SafeHtml = ({ html, className }: { html?: string | null; className?: string }) => {
  const content = useMemo(() => {
    ensureHooks();
    return parse(sanitizeHtml(html));
  }, [html]);
  if (!html) return null;
  return <div className={className ?? "rich-text"}>{content}</div>;
};

export default SafeHtml;
