import { Button } from "antd";
import Result from "./lazy-result";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";

/** Lỗi khi render route: hiện thông báo thân thiện thay vì trang trắng */
const RouteError = () => {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  if (!notFound) console.error(error);
  return (
    <Result
      status={notFound ? "404" : "500"}
      title={notFound ? "Không tìm thấy trang" : "Đã có lỗi xảy ra"}
      subTitle={notFound ? "Trang bạn tìm không tồn tại." : "Vui lòng tải lại trang hoặc thử lại sau ít phút."}
      extra={
        <Button type="primary" onClick={() => (window.location.href = "/")}>
          Về trang chủ
        </Button>
      }
    />
  );
};

export default RouteError;
