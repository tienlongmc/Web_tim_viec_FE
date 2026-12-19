import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Result } from "antd";
import { useAppDispatch } from "@/redux/hooks";
import { fetchAccount } from "@/redux/slice/accountSlide";
import { safeRedirect } from "@/config/safe-redirect";
import { setSessionHint } from "@/config/token";
import Loading from "@/components/share/loading";
import Seo from "@/components/share/seo";

/**
 * Trang BE chuyển về sau khi đăng nhập Google (không có token trên URL).
 * FE gọi /auth/refresh (cookie httpOnly) + /auth/account rồi chuyển tới ?redirect= nội bộ.
 */
const AuthCallbackPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [failed, setFailed] = useState(false);
  const redirect = safeRedirect(sp.get("redirect"));

  useEffect(() => {
    // Xóa mọi tham số nhạy cảm khỏi thanh địa chỉ / lịch sử
    window.history.replaceState({}, document.title, window.location.pathname);
    setSessionHint("1"); // backend vừa đặt cookie phiên => phải thử khôi phục
    dispatch(fetchAccount()).then((r) => {
      if (fetchAccount.fulfilled.match(r)) navigate(redirect, { replace: true });
      else setFailed(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!failed)
    return (
      <>
        <Seo title="Đang đăng nhập" noindex />
        <Loading tip="Đang hoàn tất đăng nhập..." />
      </>
    );
  return (
    <Result
      status="warning"
      title="Đăng nhập chưa thành công"
      subTitle="Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại."
      extra={
        <Link to="/login">
          <Button type="primary">Về trang đăng nhập</Button>
        </Link>
      }
    />
  );
};

export default AuthCallbackPage;
