import { useRef } from "react";
import { Skeleton } from "antd";
import type { IJob } from "@/types/backend";
import { Fx } from "@/motion";
import JobItem from "./job-item";

interface IProps {
  jobs: IJob[];
  /** Lưới nhiều cột (trang chủ) thay vì danh sách 1 cột */
  grid?: boolean;
  /** Đang tải dữ liệu mới, tạm hiển thị kết quả cũ (làm mờ nhẹ) */
  stale?: boolean;
  showSave?: boolean;
  /** Hiện dần khi cuộn tới (khối nằm dưới màn hình) thay vì hiện ngay */
  revealOnScroll?: boolean;
  /** Chỉ chạy lại hiệu ứng khi giá trị này đổi (mặc định: khi tập kết quả đổi) */
  animateKey?: string | number;
}

/** Danh sách thẻ việc làm, có hiệu ứng hiện lần lượt mỗi khi tập kết quả đổi */
const JobList = ({ jobs, grid = false, stale = false, showSave = true, revealOnScroll = false, animateKey }: IProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const listKey = animateKey ?? jobs.map((j) => j._id).join(",");
  const cls = ["job-list", grid ? "job-list--grid" : "", stale ? "is-stale" : ""].filter(Boolean).join(" ");
  return (
    <div ref={ref} className={cls} aria-busy={stale}>
      {jobs.map((job) => (
        <JobItem key={job._id} job={job} showSave={showSave} />
      ))}
      <Fx scope={ref} deps={[listKey]}>
        {(m, info) => {
          if (!info.canIntro) return;
          if (revealOnScroll) m.reveal(".job-item");
          else m.staggerIn(".job-item");
        }}
      </Fx>
    </div>
  );
};

/** Khung chờ cùng bố cục với danh sách thật (tránh nhảy trang khi dữ liệu về) */
export const JobListSkeleton = ({ count = 4, grid = false }: { count?: number; grid?: boolean }) => (
  <div className={grid ? "job-list job-list--grid" : "job-list"} aria-hidden>
    {Array.from({ length: count }).map((_, i) => (
      <div className="job-item job-item--skeleton" key={i}>
        <Skeleton.Avatar active shape="square" size={72} />
        <Skeleton active title={{ width: "70%" }} paragraph={{ rows: 2, width: ["45%", "60%"] }} />
      </div>
    ))}
  </div>
);

export default JobList;
