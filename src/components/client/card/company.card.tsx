import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Empty, Pagination, Skeleton } from "antd";
import { companyListQuery, errorMessage } from "@/config/queries";
import { companyPath } from "@/config/format";
import { backendFileUrl } from "@/config/env";
import { useIsMobile } from "@/hooks/use-media-query";
import { Fx } from "@/motion";

interface IProps {
  showPagination?: boolean;
  pageSize?: number;
  /** Tìm theo tên công ty */
  keyword?: string;
  title?: string;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** Lưới công ty (trang chủ: nhà tuyển dụng nổi bật; trang /cong-ty: có phân trang + tìm kiếm) */
const CompanyCard = ({ showPagination = false, pageSize = 8, keyword = "", title = "Nhà tuyển dụng hàng đầu" }: IProps) => {
  const [current, setCurrent] = useState(1);
  const isMobile = useIsMobile();
  const ref = useRef<HTMLDivElement>(null);
  const kw = keyword.trim();

  useEffect(() => setCurrent(1), [kw]);

  let query = `current=${current}&pageSize=${pageSize}&sort=-updatedAt`;
  if (kw) query += `&name=/${encodeURIComponent(escapeRegex(kw))}/i`;
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery(companyListQuery(query));
  const items = data?.result ?? [];
  const total = data?.meta?.total ?? 0;
  const listKey = items.map((c) => c._id).join(",");

  return (
    <section>
      <h2 className="section-title">
        <span>{title}</span>
        {!showPagination && <Link to="/cong-ty">Xem tất cả</Link>}
      </h2>
      {isError && (
        <Alert
          type="error"
          showIcon
          message={errorMessage(error, "Không tải được danh sách công ty.")}
          action={
            <Button size="small" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      {isPending ? (
        <div className="company-grid" aria-hidden>
          {Array.from({ length: Math.min(pageSize, 8) }).map((_, i) => (
            <div className="company-card" key={i}>
              <Skeleton.Avatar active size={80} shape="square" />
              <Skeleton active paragraph={false} />
            </div>
          ))}
        </div>
      ) : items.length ? (
        <div ref={ref} className={isPlaceholderData ? "company-grid is-stale" : "company-grid"}>
          {items.map((c) => (
            <Link key={c._id} to={companyPath(c)} className="company-card">
              <span className="company-card__logo">
                {c.logo ? <img src={backendFileUrl("company", c.logo)} alt="" loading="lazy" decoding="async" width={80} height={80} /> : null}
              </span>
              <span className="company-card__name">{c.name}</span>
            </Link>
          ))}
          <Fx scope={ref} deps={[listKey]}>
            {(m, info) => {
              if (!info.canIntro) return;
              if (showPagination) m.staggerIn(".company-card");
              else m.reveal(".company-card");
            }}
          </Fx>
        </div>
      ) : (
        !isError && <Empty description={kw ? "Không tìm thấy công ty phù hợp" : "Chưa có công ty nào"} />
      )}
      {showPagination && total > pageSize && (
        <div className="pager">
          <Pagination current={current} pageSize={pageSize} total={total} showSizeChanger={false} simple={isMobile} onChange={setCurrent} />
        </div>
      )}
    </section>
  );
};

export default CompanyCard;
