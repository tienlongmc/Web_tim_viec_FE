import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Empty, Pagination, Skeleton, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { errorMessage, myResumesQuery } from "@/config/queries";
import { backendFileUrl } from "@/config/env";
import { formatDate, jobPath } from "@/config/format";
import { useIsMobile } from "@/hooks/use-media-query";
import { Fx } from "@/motion";
import type { IResume } from "@/types/backend";
import Seo from "@/components/share/seo";

export const RESUME_STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Đã nộp", color: "default" },
  REVIEWING: { label: "Đang xem xét", color: "processing" },
  APPROVED: { label: "Phù hợp", color: "success" },
  REJECTED: { label: "Chưa phù hợp", color: "error" },
};

type Ref = IResume["jobId"] | IResume["companyId"];
const nameOf = (v: Ref) => (v && typeof v === "object" ? v.name ?? "" : "");
const idOf = (v: Ref) => (v && typeof v === "object" ? v._id : v || undefined);

const StatusTag = ({ status }: { status: string }) => <Tag color={RESUME_STATUS[status]?.color}>{RESUME_STATUS[status]?.label ?? status}</Tag>;

const JobLink = ({ r }: { r: IResume }) => {
  const id = idOf(r.jobId);
  const name = nameOf(r.jobId) || "Việc làm";
  const slug = r.jobId && typeof r.jobId === "object" ? (r.jobId as { slug?: string }).slug : undefined;
  return id ? <Link to={jobPath({ _id: id, name, slug })}>{name}</Link> : <>{name}</>;
};

const CvLink = ({ r }: { r: IResume }) => (
  <a href={backendFileUrl("resume", r.url)} target="_blank" rel="noopener noreferrer">
    Xem CV
  </a>
);

const PAGE_SIZE = 10;

/**
 * Việc đã ứng tuyển (GET /resumes/by-user, có phân trang).
 * Máy tính: bảng. Điện thoại: thẻ xếp dọc (bảng nhiều cột khó đọc trên màn hình hẹp).
 */
const AppliedJobsPage = () => {
  const [page, setPage] = useState(1);
  const isMobile = useIsMobile();
  const listRef = useRef<HTMLDivElement>(null);
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery(myResumesQuery(page, PAGE_SIZE));
  const items = data?.result ?? [];
  const total = data?.meta?.total ?? 0;

  const empty = (
    <Empty description="Bạn chưa ứng tuyển việc làm nào">
      <Link to="/viec-lam">
        <Button type="primary">Tìm việc ngay</Button>
      </Link>
    </Empty>
  );

  const columns: ColumnsType<IResume> = [
    { title: "Vị trí", key: "job", render: (_, r) => <JobLink r={r} /> },
    { title: "Công ty", key: "company", render: (_, r) => nameOf(r.companyId) },
    { title: "Trạng thái", dataIndex: "status", width: 150, render: (s: string) => <StatusTag status={s} /> },
    { title: "Ngày nộp", dataIndex: "createdAt", width: 130, render: (d: string) => formatDate(d) },
    { title: "CV", key: "cv", width: 100, render: (_, r) => <CvLink r={r} /> },
  ];

  return (
    <div className="site-container">
      <Seo title="Việc làm đã ứng tuyển" noindex />
      <div className="page-head">
        <h1>Việc làm đã ứng tuyển</h1>
        <p>Theo dõi trạng thái hồ sơ bạn đã nộp{total ? ` (${total})` : ""}.</p>
      </div>
      {isError && (
        <Alert
          type="error"
          showIcon
          message={errorMessage(error, "Không tải được danh sách ứng tuyển.")}
          action={
            <Button size="small" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
          style={{ marginBottom: 12 }}
        />
      )}

      {isMobile ? (
        isPending ? (
          <div className="card">
            <Skeleton active paragraph={{ rows: 3 }} />
          </div>
        ) : items.length ? (
          <div ref={listRef} className={isPlaceholderData ? "applied-list is-stale" : "applied-list"}>
            {items.map((r) => (
              <article key={r._id ?? r.url} className="applied-card card">
                <div className="applied-card__title">
                  <JobLink r={r} />
                </div>
                <div className="muted">{nameOf(r.companyId)}</div>
                <div className="applied-card__meta">
                  <StatusTag status={r.status} />
                  <span className="muted">Nộp ngày {formatDate(r.createdAt)}</span>
                  <CvLink r={r} />
                </div>
              </article>
            ))}
            <Fx scope={listRef} deps={[data?.meta?.current]}>
              {(m, info) => {
                if (info.canIntro) m.staggerIn(".applied-card");
              }}
            </Fx>
          </div>
        ) : (
          !isError && <div className="card">{empty}</div>
        )
      ) : (
        <div className="card">
          <Table<IResume>
            rowKey={(r) => r._id ?? r.url}
            columns={columns}
            dataSource={items}
            loading={isPending || isPlaceholderData}
            pagination={false}
            locale={{ emptyText: isError ? "Không tải được dữ liệu" : empty }}
          />
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="pager">
          <Pagination current={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} showSizeChanger={false} simple={isMobile} />
        </div>
      )}
    </div>
  );
};

export default AppliedJobsPage;
