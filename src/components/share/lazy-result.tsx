import { lazy, Suspense } from "react";
import type { ResultProps } from "antd";

const AntResult = lazy(() => import("antd/es/result"));

/**
 * Result của Ant Design (kèm hình minh hoạ 403 / 404 / 500) khá nặng mà chỉ hiện khi có lỗi:
 * tải lười để không nằm trong gói tải lần đầu.
 */
const LazyResult = (props: ResultProps) => (
  <Suspense fallback={null}>
    <AntResult {...props} />
  </Suspense>
);

export default LazyResult;
