import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, App, Breadcrumb, Button, Result, Skeleton, Tag } from "antd";
import { CheckCircleFilled, ShareAltOutlined } from "@ant-design/icons";
import { appliedQuery, errorMessage, errorStatus, jobDetailQuery, similarJobsQuery } from "@/config/queries";
import { companyPath, formatDate, formatSalary, idFromSlug, isExpired, jobPath, stripHtml, timeAgo } from "@/config/format";
import { CATEGORIES, getLocationLabel, labelOf, LEVELS, SKILLS, WORK_TYPES } from "@/config/job-options";
import { backendFileUrl, ENV } from "@/config/env";
import { BRAND } from "@/config/brand";
import { useAppSelector } from "@/redux/hooks";
import { useIsCompact } from "@/hooks/use-media-query";
import type { IJob } from "@/types/backend";
import { Fx } from "@/motion";
import SafeHtml from "@/components/share/safe-html";
import Seo from "@/components/share/seo";
import JobList from "@/components/job/job-list";
import SaveJobButton from "@/components/job/save-job-button";
import ApplyModal from "@/components/client/modal/apply.modal";

/** Dữ liệu có cấu trúc để Google hiểu đây là tin tuyển dụng (Google for Jobs) */
const jobPostingLd = (job: IJob) => ({
  "@context": "https://schema.org/",
  "@type": "JobPosting",
  title: job.name,
  description: job.description || job.name,
  datePosted: job.createdAt || job.startDate,
  validThrough: job.endDate,
  employmentType: job.workType === "REMOTE" || job.workType === "FREELANCE" ? "CONTRACTOR" : job.workType || "FULL_TIME",
  ...(job.workType === "REMOTE" ? { jobLocationType: "TELECOMMUTE" } : {}),
  hiringOrganization: {
    "@type": "Organization",
    name: job.company?.name,
    logo: backendFileUrl("company", job.company?.logo) || undefined,
  },
  jobLocation: {
    "@type": "Place",
    address: { "@type": "PostalAddress", addressLocality: getLocationLabel(job.location), addressCountry: "VN" },
  },
  ...(job.salaryMin || job.salaryMax || job.salary
    ? {
        baseSalary: {
          "@type": "MonetaryAmount",
          currency: "VND",
          value: {
            "@type": "QuantitativeValue",
            minValue: job.salaryMin || job.salary,
            maxValue: job.salaryMax || job.salary,
            unitText: "MONTH",
          },
        },
      }
    : {}),
});

const Fact = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div>
    <div className="fact-label">{label}</div>
    <div className="fact-value">{value || "Không yêu cầu"}</div>
  </div>
);

const ClientJobDetailPage = () => {
  const { slug } = useParams();
  const id = idFromSlug(slug);
  const { message } = App.useApp();
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);
  const isCompact = useIsCompact();
  const [applyOpen, setApplyOpen] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const { data: job, isPending, error, refetch } = useQuery({ ...jobDetailQuery(id ?? ""), enabled: !!id });
  const { data: similar = [] } = useQuery({ ...similarJobsQuery({ _id: id ?? "", skills: job?.skills ?? [] }), enabled: !!job });
  const { data: applied = false } = useQuery({ ...appliedQuery(id ?? ""), enabled: !!id && isAuthenticated });

  if (!id) return <Navigate to="/viec-lam" replace />;

  if (isPending)
    return (
      <div className="site-container">
        <div className="job-detail">
          <div className="card">
            <Skeleton active title={{ width: "60%" }} paragraph={{ rows: 12 }} />
          </div>
          <aside className="card">
            <Skeleton active avatar paragraph={{ rows: 3 }} />
          </aside>
        </div>
      </div>
    );

  if (!job) {
    const notFound = errorStatus(error) === 404 || errorStatus(error) === 400;
    return (
      <div className="site-container">
        <Seo title="Không tìm thấy việc làm" noindex />
        <Result
          status={notFound ? "404" : "error"}
          title={notFound ? "Tin tuyển dụng không tồn tại hoặc đã bị gỡ" : errorMessage(error, "Không tải được tin tuyển dụng")}
          extra={[
            !notFound && (
              <Button key="retry" onClick={() => refetch()}>
                Thử lại
              </Button>
            ),
            <Link key="list" to="/viec-lam">
              <Button type="primary">Xem việc làm khác</Button>
            </Link>,
          ]}
        />
      </div>
    );
  }

  const expired = isExpired(job);
  const canonical = jobPath(job);
  const logo = backendFileUrl("company", job.company?.logo);

  const share = async () => {
    const url = `${ENV.FRONTEND_URL}${canonical}`;
    try {
      if (navigator.share) await navigator.share({ title: job.name, url });
      else {
        await navigator.clipboard.writeText(url);
        message.success("Đã sao chép liên kết");
      }
    } catch {
      /* người dùng hủy chia sẻ */
    }
  };

  const applyButton = (
    <Button
      type="primary"
      size="large"
      block
      disabled={expired || applied}
      icon={applied ? <CheckCircleFilled /> : undefined}
      onClick={() => setApplyOpen(true)}
    >
      {expired ? "Đã hết hạn nộp" : applied ? "Đã ứng tuyển" : "Ứng tuyển ngay"}
    </Button>
  );

  return (
    <div className="site-container" ref={pageRef}>
      <Seo
        title={`${job.name}${job.company?.name ? ` - ${job.company.name}` : ""}`}
        description={`${job.company?.name ?? BRAND.name} tuyển ${job.name} tại ${getLocationLabel(job.location)}, lương ${formatSalary(job)}. ${stripHtml(job.description).slice(0, 100)}`}
        path={canonical}
        image={logo || undefined}
        type="article"
        noindex={expired}
        jsonLd={expired ? undefined : jobPostingLd(job)}
      />
      <Breadcrumb
        className="crumbs"
        items={[{ title: <Link to="/">Trang chủ</Link> }, { title: <Link to="/viec-lam">Việc làm</Link> }, { title: job.name }]}
      />

      <div className="job-detail">
        <div>
          <section className="card" data-fx="block">
            <h1>{job.name}</h1>
            {job.company?.name && <div className="job-detail__company">{job.company.name}</div>}
            {expired && <Alert type="warning" showIcon message="Tin tuyển dụng đã hết hạn hoặc tạm dừng nhận hồ sơ." style={{ marginBottom: 12 }} />}
            <div className="job-detail__facts">
              <Fact label="Mức lương" value={<span className="salary">{formatSalary(job)}</span>} />
              <Fact label="Địa điểm" value={getLocationLabel(job.location)} />
              {/* tin đăng từ backend cũ không có kinh nghiệm / hình thức / ngành nghề => không hiện ô trống */}
              {typeof job.experience === "number" && <Fact label="Kinh nghiệm" value={job.experience ? `${job.experience} năm` : "Không yêu cầu"} />}
              <Fact label="Cấp bậc" value={labelOf(LEVELS, job.level)} />
              {job.workType && <Fact label="Hình thức" value={labelOf(WORK_TYPES, job.workType)} />}
              <Fact label="Số lượng tuyển" value={job.quantity ? `${job.quantity} người` : undefined} />
              <Fact label="Hạn nộp hồ sơ" value={formatDate(job.endDate)} />
              {job.category && <Fact label="Ngành nghề" value={labelOf(CATEGORIES, job.category)} />}
              <Fact label="Cập nhật" value={timeAgo(job.updatedAt)} />
            </div>
            <div className="job-detail__actions">
              <div className="job-detail__apply">{applyButton}</div>
              <SaveJobButton jobId={job._id} withText />
              <Button size="large" icon={<ShareAltOutlined />} onClick={share}>
                Chia sẻ
              </Button>
            </div>
          </section>

          <section className="card" data-fx="block">
            {!!job.skills?.length && (
              <div className="chip-list" style={{ marginTop: 0 }}>
                {job.skills.map((s) => (
                  <Link key={s} to={`/viec-lam?skills=${encodeURIComponent(s)}`}>
                    <Tag className="brand-tag">{labelOf(SKILLS, s)}</Tag>
                  </Link>
                ))}
              </div>
            )}
            <h2>Mô tả công việc</h2>
            <SafeHtml html={job.description} />
            {job.requirements && (
              <>
                <h2>Yêu cầu ứng viên</h2>
                <SafeHtml html={job.requirements} />
              </>
            )}
            {job.benefits && (
              <>
                <h2>Quyền lợi</h2>
                <SafeHtml html={job.benefits} />
              </>
            )}
            <h2>Cách thức ứng tuyển</h2>
            <p>
              Ứng viên nộp hồ sơ trực tuyến bằng nút <b>Ứng tuyển ngay</b>
              {job.endDate ? ` trước ngày ${formatDate(job.endDate)}` : ""}.
            </p>
          </section>
        </div>

        <aside className="job-detail__aside">
          {job.company?._id && (
            <section className="card company-box" data-fx="block">
              {logo && <img src={logo} alt={job.company.name} loading="lazy" width={96} height={96} />}
              <div className="company-box__name">{job.company.name}</div>
              <Link to={companyPath(job.company)}>
                <Button block>Xem trang công ty</Button>
              </Link>
            </section>
          )}
          <section className="card" data-fx="block">
            <h3 className="aside-title">Việc làm tương tự</h3>
            {similar.length ? <JobList jobs={similar} showSave={false} revealOnScroll /> : <p className="muted">Chưa có việc làm tương tự.</p>}
          </section>
        </aside>
      </div>

      {/* Các khối hiện lần lượt khi mở trang */}
      <Fx scope={pageRef} deps={[job._id]}>
        {(m, info) => {
          if (info.canIntro) m.staggerIn("[data-fx='block']", { y: 20 });
        }}
      </Fx>

      {/* Điện thoại / máy tính bảng: thanh hành động cố định ở đáy (vẽ ra ngoài vùng chuyển trang) */}
      {isCompact &&
        createPortal(
          <div ref={barRef} className="action-bar" role="region" aria-label="Ứng tuyển">
            <SaveJobButton jobId={job._id} />
            <div className="action-bar__main">{applyButton}</div>
            <Fx scope={barRef}>
              {(m) => {
                if (barRef.current) m.slideUp(barRef.current);
              }}
            </Fx>
          </div>,
          document.body
        )}

      <ApplyModal isModalOpen={applyOpen} setIsModalOpen={setApplyOpen} jobDetail={job} />
    </div>
  );
};

export default ClientJobDetailPage;
