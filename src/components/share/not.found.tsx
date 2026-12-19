import { useNavigate } from "react-router-dom";
import { Button, Result } from "antd";
import Seo from "./seo";

const NotFound = () => {
  const navigate = useNavigate();
  return (
    <>
      <Seo title="Không tìm thấy trang" noindex />
      <Result
        status="404"
        title="404"
        subTitle="Trang bạn tìm không tồn tại hoặc đã bị xóa."
        extra={
          <Button type="primary" onClick={() => navigate("/")}>
            Về trang chủ
          </Button>
        }
      />
    </>
  );
};

export default NotFound;
