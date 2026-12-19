import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import JobCard from "@/components/client/card/job.card";
import CompanyCard from "@/components/client/card/company.card";
import JobSearchBox from "@/components/job/job-search-box";
import Seo from "@/components/share/seo";
import { BRAND } from "@/config/brand";
import { CATEGORIES } from "@/config/job-options";
import { filterToSearch } from "@/config/job-query";
import { ENV } from "@/config/env";
import { useIsV2 } from "@/config/backend";
import { Fx } from "@/motion";

const HOT_KEYWORDS = ["Kế toán", "Nhân viên kinh doanh", "Marketing", "ReactJS", "Java", "Chăm sóc khách hàng", "Thực tập"];

const HomePage = () => {
  const navigate = useNavigate();
  const isV2 = useIsV2();
  const heroRef = useRef<HTMLElement>(null);
  const catRef = useRef<HTMLElement>(null);

  return (
    <>
      <Seo
        description={`${BRAND.tagline}. Tìm việc làm mới nhất theo ngành nghề, địa điểm, mức lương trên toàn quốc.`}
        path="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: BRAND.name,
          url: ENV.FRONTEND_URL,
          potentialAction: {
            "@type": "SearchAction",
            target: `${ENV.FRONTEND_URL}/viec-lam?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <section className="hero" ref={heroRef}>
        <div className="site-container">
          <h1 data-hero="title">Tìm việc làm phù hợp với bạn</h1>
          <p data-hero="sub">{BRAND.tagline}</p>
          <JobSearchBox onSearch={(q, loc) => navigate(`/viec-lam?${filterToSearch({ q: q || undefined, loc })}`)} />
          <div className="chip-list hero__chips" aria-label="Từ khóa phổ biến">
            {HOT_KEYWORDS.map((k) => (
              <Link key={k} to={`/viec-lam?q=${encodeURIComponent(k)}`} className="hero__chip" data-hero="chip">
                {k}
              </Link>
            ))}
          </div>
        </div>
        {/* Mở đầu: tiêu đề -> mô tả -> ô tìm kiếm -> từ khóa (bỏ qua ở lần tải trang đầu để hiện nội dung ngay) */}
        <Fx scope={heroRef}>
          {(m, info) => {
            if (info.canIntro) m.heroIntro();
          }}
        </Fx>
      </section>

      <div className="site-container home-sections">
        <JobCard title="Việc làm mới nhất" />

        {/* lọc theo ngành nghề cần backend mới */}
        {isV2 && (
        <section ref={catRef}>
          <h2 className="section-title">Ngành nghề nổi bật</h2>
          <div className="category-grid">
            {CATEGORIES.slice(0, 12).map((c) => (
              <Link key={c.value} to={`/viec-lam?${filterToSearch({ cat: [c.value] })}`} className="category-card">
                {c.label}
              </Link>
            ))}
          </div>
          <Fx scope={catRef}>
            {(m) => {
              m.reveal(".category-card");
            }}
          </Fx>
        </section>
        )}

        <JobCard title="Việc làm lương cao" sort="-salary" pageSize={6} moreLink="/viec-lam?sort=-salary" revealOnScroll />

        <CompanyCard />
      </div>
    </>
  );
};

export default HomePage;
