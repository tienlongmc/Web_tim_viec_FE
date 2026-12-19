import { Spin } from "antd";

/** Khung chờ khi đang kết nối chat / gọi video */
const ChatLoader = ({ text = "Đang kết nối..." }: { text?: string }) => (
  <div
    role="status"
    aria-live="polite"
    style={{ minHeight: "60vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 16 }}
  >
    <Spin size="large" />
    <p style={{ color: "#6b7280" }}>{text}</p>
  </div>
);

export default ChatLoader;
