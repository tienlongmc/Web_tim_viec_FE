import { Tag } from "antd";
import { Link } from "react-router-dom";
import type { IJob } from "@/types/backend";
import { formatSalary, jobPath, timeAgo } from "@/config/format";
import { getLocationLabel } from "@/config/job-options";
import { backendFileUrl } from "@/config/env";
import SaveJobButton from "./save-job-button";

/** Logo lỗi / không tồn tại: ẩn đi thay vì hiện biểu tượng ảnh vỡ */
export const hideBrokenImage = (e: React.SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.visibility = "hidden";
};

/** Thẻ việc làm dùng chung (trang chủ, tìm kiếm, việc đã lưu, việc tương tự) */
const JobItem = ({ job, showSave = true }: { job: IJob; showSave?: boolean }) => {
  const href = jobPath(job);
  const logo = backendFileUrl("company", job.company?.logo);
  return (
    <article className="job-item" data-testid="job-item">
      <Link to={href} className="job-item__logo" tabIndex={-1} aria-hidden>
        {logo ? <img src={logo} alt="" loading="lazy" decoding="async" width={72} height={72} onError={hideBrokenImage} /> : null}
      </Link>
      <div className="job-item__body">
        <Link to={href} className="job-item__title" style={{ paddingRight: showSave ? 32 : 0 }}>
          {job.name}
        </Link>
        <div className="job-item__company">{job.company?.name}</div>
        <div className="job-item__meta">
          <Tag className="job-item__salary">{formatSalary(job)}</Tag>
          <Tag>{getLocationLabel(job.location)}</Tag>
          {job.updatedAt && <Tag bordered={false}>{timeAgo(job.updatedAt)}</Tag>}
        </div>
      </div>
      {showSave && (
        <div className="job-item__save">
          <SaveJobButton jobId={job._id} />
        </div>
      )}
    </article>
  );
};

export default JobItem;
