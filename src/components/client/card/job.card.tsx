import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Empty } from "antd";
import { errorMessage, jobListQuery } from "@/config/queries";
import JobList, { JobListSkeleton } from "@/components/job/job-list";

interface IProps {
  title?: string;
  sort?: string;
  pageSize?: number;
  moreLink?: string;
  /** Khối nằm dưới màn hình đầu: hiện dần khi cuộn tới */
  revealOnScroll?: boolean;
}

/** Khối việc làm trên trang chủ (mới nhất / lương cao) */
const JobCard = ({ title = "Việc làm mới nhất", sort = "-updatedAt", pageSize = 12, moreLink = "/viec-lam", revealOnScroll = false }: IProps) => {
  const { data, isPending, isError, error, refetch } = useQuery(jobListQuery({ page: 1, pageSize, sort }));
  const jobs = data?.result ?? [];

  return (
    <section>
      <h2 className="section-title">
        <span>{title}</span>
        <Link to={moreLink}>Xem tất cả</Link>
      </h2>
      {isError && (
        <Alert
          type="error"
          showIcon
          message={errorMessage(error, "Không tải được việc làm.")}
          action={
            <Button size="small" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      {isPending ? (
        // khung chờ cao bằng danh sách thật => trang không nhảy khi dữ liệu về
        <JobListSkeleton count={pageSize} grid />
      ) : jobs.length ? (
        <JobList jobs={jobs} grid revealOnScroll={revealOnScroll} />
      ) : (
        !isError && <Empty description="Chưa có việc làm nào" />
      )}
    </section>
  );
};

export default JobCard;
