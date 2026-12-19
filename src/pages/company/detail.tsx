import { useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Breadcrumb, Button, Empty, Pagination, Result, Skeleton } from "antd";
import { EnvironmentOutlined } from "@ant-design/icons";
import { companyDetailQuery, errorStatus, jobListQuery } from "@/config/queries";
import { companyPath, idFromSlug, stripHtml } from "@/config/format";
import { backendFileUrl } from "@/config/env";
import { useIsMobile } from "@/hooks/use-media-query";
import { Fx } from "@/motion";
import SafeHtml from "@/components/share/safe-html";
import Seo from "@/components/share/seo";
import JobList, { JobListSkeleton } from "@/components/job/job-list";

const PAGE_SIZE = 6;

/** Trang công ty: giới thiệu + danh sách việc đang tuyển (GET /jobs?company._id=) */
const ClientCompanyDetailPage = () => {
  const { slug } = useParams();
  const id = idFromSlug(slug);
  const isMobile = useIsMobile();
  const [page, setPage] = useState(1);
  const pageRef = useRef<HTMLDivElement>(null);

  const { data: company, isPending, error, refetch } = useQuery({ ...companyDetailQuery(id ?? ""), enabled: !!id });
  const jobsQuery = useQuery({
    ...jobListQuery(`current=${page}&pageSize=${PAGE_SIZE}&company._id=${id}&sort=-updatedAt`),
    enabled: !!id,
  });
  const jobs = jobsQuery.data?.result ?? [];
  const jobTotal = jobsQuery.data?.meta?.total ?? 0;

  if (!id) return <Navigate to="/cong-ty" replace />;

  if (isPending)
    return (
      <div className="site-container">
        <div className="card">
          <Skeleton avatar active paragraph={{ rows: 8 }} />
        </div>
      </div>
    );

  if (!company) {
    const notFound = errorStatus(error) === 404 || errorStatus(error) === 400;
    return (
      <div className="site-container">
        <Seo title="Không tìm thấy công ty" noindex />
        <Result
          status={notFound ? "404" : "error"}
          title={notFound ? "Công ty không tồn tại" : "Không tải được thông tin công ty"}
          extra={[
            !notFound && (
              <Button key="r" onClick={() => refetch()}>
                Thử lại
              </Button>
            ),
            <Link key="l" to="/cong-ty">
              <Button type="primary">Xem công ty khác</Button>
            </Link>,
          ]}
        />
      </div>
    );
  }

  const logo = backendFileUrl("company", company.logo);
  return (
    <div className="site-container" ref={pageRef}>
      <Seo
        title={`${company.name} tuyển dụng`}
        description={`${company.name}: ${jobTotal} việc làm đang tuyển. ${stripHtml(company.description).slice(0, 120)}`}
        path={companyPath(company)}
        image={logo || undefined}
        jsonLd={{ "@context": "https://schema.org", "@type": "Organization", name: company.name, logo: logo || undefined, address: company.address }}
      />
      <Breadcrumb className="crumbs" items={[{ title: <Link to="/">Trang chủ</Link> }, { title: <Link to="/cong-ty">Công ty</Link> }, { title: company.name }]} />

      <section className="card company-head" data-fx="block">
        {logo && <img src={logo} alt="" width={96} height={96} />}
        <div>
          <h1>{company.name}</h1>
          {company.address && (
            <p className="muted">
              <EnvironmentOutlined /> {company.address}
            </p>
          )}
        </div>
      </section>

      <div className="job-detail">
        <section className="card" data-fx="block">
          <h2 className="aside-title">Việc làm đang tuyển ({jobTotal})</h2>
          {jobsQuery.isPending ? (
            <JobListSkeleton count={3} />
          ) : jobs.length ? (
            <JobList jobs={jobs} stale={jobsQuery.isPlaceholderData} />
          ) : (
            <Empty description="Công ty hiện chưa có tin tuyển dụng" />
          )}
          {jobTotal > PAGE_SIZE && (
            <div className="pager">
              <Pagination current={page} pageSize={PAGE_SIZE} total={jobTotal} onChange={setPage} showSizeChanger={false} simple={isMobile} />
            </div>
          )}
        </section>
        <aside className="card" data-fx="block">
          <h2 className="aside-title">Giới thiệu công ty</h2>
          {company.description ? <SafeHtml html={company.description} /> : <p className="muted">Chưa có thông tin giới thiệu.</p>}
        </aside>
      </div>

      <Fx scope={pageRef} deps={[company._id]}>
        {(m, info) => {
          if (info.canIntro) m.staggerIn("[data-fx='block']", { y: 20 });
        }}
      </Fx>
    </div>
  );
};

export default ClientCompanyDetailPage;
