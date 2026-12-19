import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Empty, Pagination } from "antd";
import { useBackendCaps } from "@/config/backend";
import { errorMessage, savedJobsQuery } from "@/config/queries";
import { useAppSelector } from "@/redux/hooks";
import { useIsMobile } from "@/hooks/use-media-query";
import JobList, { JobListSkeleton } from "@/components/job/job-list";
import Seo from "@/components/share/seo";

const PAGE_SIZE = 10;

const SavedJobsPage = () => {
  const [page, setPage] = useState(1);
  const isMobile = useIsMobile();
  const userId = useAppSelector((s) => s.account.user._id);
  const caps = useBackendCaps();
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery(savedJobsQuery(userId, page, PAGE_SIZE));
  const jobs = data?.result ?? [];
  const total = data?.meta?.total ?? 0;

  // bỏ lưu hết việc ở trang cuối => lùi về trang trước
  useEffect(() => {
    if (data && !jobs.length && page > 1) setPage((p) => p - 1);
  }, [data, jobs.length, page]);

  return (
    <div className="site-container">
      <Seo title="Việc làm đã lưu" noindex />
      <div className="page-head">
        <h1>Việc làm đã lưu</h1>
        <p>Các tin bạn đã lưu để xem lại và ứng tuyển sau{total ? ` (${total})` : ""}.</p>
      </div>
      {caps && !caps.v2 && (
        <Alert type="info" showIcon message="Danh sách này đang được lưu trên trình duyệt của thiết bị này." style={{ marginBottom: 12 }} />
      )}
      {isError && (
        <Alert
          type="error"
          showIcon
          message={errorMessage(error, "Không tải được việc đã lưu.")}
          action={
            <Button size="small" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      {isPending ? (
        <JobListSkeleton count={3} />
      ) : jobs.length ? (
        <JobList jobs={jobs} stale={isPlaceholderData} animateKey={data?.meta?.current ?? page} />
      ) : (
        !isError && (
          <div className="card">
            <Empty description="Bạn chưa lưu việc làm nào">
              <Link to="/viec-lam">
                <Button type="primary">Tìm việc ngay</Button>
              </Link>
            </Empty>
          </div>
        )
      )}
      {total > PAGE_SIZE && (
        <div className="pager">
          <Pagination current={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} showSizeChanger={false} simple={isMobile} />
        </div>
      )}
    </div>
  );
};

export default SavedJobsPage;
