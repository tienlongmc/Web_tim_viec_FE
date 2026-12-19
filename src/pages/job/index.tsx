import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Badge, Button, Drawer, Empty, Pagination, Select } from "antd";
import { FilterOutlined } from "@ant-design/icons";
import { countActiveFilters, DEFAULT_PAGE_SIZE, DEFAULT_SORT, filterToSearch, parseFilter } from "@/config/job-query";
import type { IJobFilter } from "@/config/job-query";
import { useIsV2 } from "@/config/backend";
import { errorMessage, jobListQuery } from "@/config/queries";
import { getLocationLabel, SORTS } from "@/config/job-options";
import { useIsMobile } from "@/hooks/use-media-query";
import { prefersReducedMotion } from "@/motion";
import JobList, { JobListSkeleton } from "@/components/job/job-list";
import JobFilters from "@/components/job/job-filters";
import FilterChips from "@/components/job/filter-chips";
import JobSearchBox from "@/components/job/job-search-box";
import Seo from "@/components/share/seo";

/**
 * Trang tìm việc: bộ lọc + sắp xếp + phân trang. Toàn bộ trạng thái nằm trên URL
 * (/viec-lam?q=react&loc=HANOI&salary=15-20&page=2) => chia sẻ / quay lại được.
 *  - Máy tính: bộ lọc cố định bên trái
 *  - Máy tính bảng: bộ lọc trong ngăn kéo, kết quả 2 cột
 *  - Điện thoại: bộ lọc là tấm trượt từ dưới lên, kết quả 1 cột
 */
const JobSearchPage = () => {
  const [sp, setSp] = useSearchParams();
  const filter = useMemo(() => parseFilter(sp), [sp]);
  const isMobile = useIsMobile();
  const [drawer, setDrawer] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const isV2 = useIsV2();
  const { data, isPending, isError, error, isPlaceholderData, refetch } = useQuery(jobListQuery(filter));
  const jobs = data?.result ?? [];
  const total = data?.meta?.total ?? 0;

  const update = (patch: Partial<IJobFilter>, resetPage = true) => {
    const next = { ...filter, ...patch, ...(resetPage ? { page: 1 } : {}) };
    setSp(filterToSearch(next));
  };
  const reset = () => setSp(filter.q ? { q: filter.q } : {});

  const goPage = (page: number) => {
    update({ page }, false);
    topRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  };

  const activeCount = countActiveFilters(filter, isV2);
  const heading = filter.q
    ? `Việc làm "${filter.q}"`
    : filter.loc?.length === 1
      ? `Việc làm tại ${getLocationLabel(filter.loc[0])}`
      : "Tìm việc làm";
  const query = sp.toString();
  const filters = <JobFilters value={filter} v2={isV2} onChange={(p) => update(p)} onReset={reset} />;

  return (
    <div className="site-container">
      <Seo
        title={heading}
        description={`${total ? total.toLocaleString("vi-VN") : "Hàng nghìn"} việc làm mới nhất${filter.q ? ` cho "${filter.q}"` : ""}, lọc theo ngành nghề, địa điểm, mức lương, kinh nghiệm.`}
        path={`/viec-lam${query ? `?${query}` : ""}`}
        noindex={(filter.page ?? 1) > 1 && !total}
      />
      <div className="job-search__box">
        <JobSearchBox defaultQ={filter.q ?? ""} defaultLoc={filter.loc} onSearch={(q, loc) => update({ q: q || undefined, loc })} />
      </div>

      <div className="job-search">
        <aside className="job-search__filters card" aria-label="Bộ lọc">
          {filters}
        </aside>

        <section aria-live="polite" aria-busy={isPending || isPlaceholderData}>
          <div ref={topRef} className="job-search__toolbar">
            <h1>
              {heading}
              {data && <span className="muted"> · {total.toLocaleString("vi-VN")} kết quả</span>}
            </h1>
            <div className="job-search__tools">
              <Badge count={activeCount} size="small">
                <Button className="filter-mobile-btn" icon={<FilterOutlined />} onClick={() => setDrawer(true)}>
                  Bộ lọc
                </Button>
              </Badge>
              <Select
                value={filter.sort || DEFAULT_SORT}
                options={SORTS}
                popupMatchSelectWidth={false}
                onChange={(sort) => update({ sort })}
                style={{ width: 170 }}
                aria-label="Sắp xếp"
              />
            </div>
          </div>

          <FilterChips value={filter} v2={isV2} onChange={(p) => update(p)} onReset={reset} />

          {isError && (
            <Alert
              type="error"
              showIcon
              message={errorMessage(error, "Không tải được danh sách việc làm.")}
              action={
                <Button size="small" onClick={() => refetch()}>
                  Thử lại
                </Button>
              }
              style={{ marginBottom: 12 }}
            />
          )}

          {isPending ? (
            <JobListSkeleton count={6} />
          ) : jobs.length ? (
            <JobList jobs={jobs} stale={isPlaceholderData} />
          ) : (
            !isError && (
              <div className="card">
                <Empty description="Không tìm thấy việc làm phù hợp. Thử bỏ bớt bộ lọc hoặc đổi từ khóa.">
                  {activeCount > 0 && <Button onClick={reset}>Xóa bộ lọc</Button>}
                </Empty>
              </div>
            )
          )}

          {total > DEFAULT_PAGE_SIZE && (
            <div className="pager">
              <Pagination
                current={filter.page}
                pageSize={DEFAULT_PAGE_SIZE}
                total={total}
                showSizeChanger={false}
                simple={isMobile}
                onChange={goPage}
              />
            </div>
          )}
        </section>
      </div>

      <Drawer
        title="Bộ lọc"
        placement={isMobile ? "bottom" : "left"}
        open={drawer}
        onClose={() => setDrawer(false)}
        width={340}
        height="86%"
        rootClassName={isMobile ? "sheet" : undefined}
        footer={
          <Button type="primary" block size="large" onClick={() => setDrawer(false)}>
            Xem {total.toLocaleString("vi-VN")} kết quả
          </Button>
        }
      >
        {filters}
      </Drawer>
    </div>
  );
};

export default JobSearchPage;
