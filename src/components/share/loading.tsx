import { Spin } from "antd";

/** Màn hình chờ toàn trang (khôi phục phiên, tải route) */
const Loading = ({ tip = "Đang tải..." }: { tip?: string }) => (
  <div
    role="status"
    aria-live="polite"
    style={{ minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}
  >
    <Spin size="large" />
    <span style={{ color: "#666" }}>{tip}</span>
  </div>
);

export default Loading;
