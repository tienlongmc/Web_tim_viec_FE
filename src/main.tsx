import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { HelmetProvider } from "react-helmet-async";
import { ConfigProvider, App as AntApp } from "antd";
import viVN from "antd/locale/vi_VN";
import { QueryClientProvider } from "@tanstack/react-query";
import { store } from "@/redux/store";
import { getEnvErrors } from "@/config/env";
import { queryClient } from "@/config/query-client";
import { scheduleMotionLoad } from "@/motion";
import { THEME } from "@/config/theme";
import { MQ, useMediaQuery } from "@/hooks/use-media-query";
import App from "./App";
import "styles/global.scss";

// message / notification / Modal gọi kiểu tĩnh (antd.message.success...) cũng theo màu và ngôn ngữ của web
ConfigProvider.config({
  holderRender: (children) => (
    <ConfigProvider locale={viVN} theme={THEME}>
      {children}
    </ConfigProvider>
  ),
});

/** Thiết bị cảm ứng: nút / ô nhập cao hơn (40px) cho dễ chạm; máy dùng chuột giữ cỡ chuẩn */
const Root = () => {
  const touch = useMediaQuery(MQ.touch);
  return (
    <ConfigProvider locale={viVN} theme={THEME} componentSize={touch ? "large" : "middle"}>
      <AntApp>
        <App />
      </AntApp>
    </ConfigProvider>
  );
};

const root = ReactDOM.createRoot(document.getElementById("root") as HTMLElement);
const envErrors = getEnvErrors();

if (envErrors.length) {
  // Thiếu / sai cấu hình => báo rõ thay vì app gọi API sai địa chỉ
  console.error("[env]", envErrors.join("; "));
  root.render(
    <div style={{ padding: 32, fontFamily: "sans-serif", maxWidth: 640, margin: "0 auto" }}>
      <h1>Thiếu cấu hình</h1>
      <ul>
        {envErrors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
      <p>
        Sao chép <code>.env.example</code> thành <code>.env</code> (hoặc đặt biến môi trường trên hosting), điền giá trị rồi chạy / build lại.
      </p>
    </div>
  );
} else {
  root.render(
    <React.StrictMode>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <Provider store={store}>
            <Root />
          </Provider>
        </QueryClientProvider>
      </HelmetProvider>
    </React.StrictMode>
  );
  // GSAP nạp sau lần vẽ đầu (lúc trình duyệt rảnh) để không làm chậm trang đầu
  scheduleMotionLoad();
}
