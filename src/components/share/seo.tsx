import { Helmet } from "react-helmet-async";
import { BRAND } from "@/config/brand";
import { ENV } from "@/config/env";

interface IProps {
  title?: string;
  description?: string;
  image?: string;
  /** Đường dẫn chuẩn (canonical), ví dụ /viec-lam/abc-123 */
  path?: string;
  type?: "website" | "article";
  noindex?: boolean;
  /** Dữ liệu có cấu trúc (JSON-LD), ví dụ JobPosting */
  jsonLd?: Record<string, unknown>;
}

const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Thẻ title/meta/Open Graph cho từng trang */
const Seo = ({ title, description, image, path, type = "website", noindex, jsonLd }: IProps) => {
  const fullTitle = title ? `${title} | ${BRAND.name}` : `${BRAND.name} - ${BRAND.tagline}`;
  const desc = clip(description || BRAND.tagline);
  const url = path ? `${ENV.FRONTEND_URL}${path}` : undefined;
  const img = image || `${ENV.FRONTEND_URL}/og-image.png`;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      {url && <link rel="canonical" href={url} />}
      <meta property="og:site_name" content={BRAND.name} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:image" content={img} />
      {url && <meta property="og:url" content={url} />}
      <meta name="twitter:card" content="summary_large_image" />
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd).replace(/</g, "\u003c")}</script>}
    </Helmet>
  );
};

export default Seo;
