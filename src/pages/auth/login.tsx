import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Divider, Form, Input } from "antd";
import { GoogleOutlined } from "@ant-design/icons";
import { callGoogleLogin, callLogin, callResendActivation } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { useIsV2 } from "@/config/backend";
import { establishSession } from "@/config/session";
import { safeRedirect } from "@/config/safe-redirect";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setUserLoginInfo } from "@/redux/slice/accountSlide";
import { BRAND } from "@/config/brand";
import Seo from "@/components/share/seo";
import { trimValue } from "@/config/format";
import AuthCard from "@/components/auth/auth-card";

const LoginPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [sp] = useSearchParams();
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);
  const isV2 = useIsV2();
  const [inactiveEmail, setInactiveEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    sp.get("error") === "google" ? "Đăng nhập Google chưa thành công, vui lòng thử lại." : null
  );
  // Chỉ cho quay về đường dẫn nội bộ (chặn open redirect)
  const callback = safeRedirect(sp.get("callback"));

  // Đã đăng nhập (kể cả khi phiên khôi phục xong sau khi vào trang) => chuyển đi
  useEffect(() => {
    if (isAuthenticated) navigate(callback, { replace: true });
  }, [isAuthenticated, callback, navigate]);

  const onFinish = async ({ username, password }: { username: string; password: string }) => {
    setSubmitting(true);
    setError(null);
    setInactiveEmail(null);
    const res = await callLogin(username.trim(), password);
    if (res?.data?.access_token) {
      await establishSession(res.data.access_token);
      dispatch(setUserLoginInfo(res.data.user));
      navigate(callback, { replace: true });
    } else if (/activat|kích hoạt/i.test(String(res?.message ?? ""))) {
      setInactiveEmail(username.trim());
      setError("Tài khoản chưa được kích hoạt. Hãy nhập mã kích hoạt đã gửi tới email của bạn.");
    } else {
      setError(getErrorMessage(res, "Email hoặc mật khẩu không đúng."));
    }
    setSubmitting(false);
  };

  /** Gửi lại mã kích hoạt rồi mở trang nhập mã (cần backend mới) */
  const goActivate = async () => {
    if (!inactiveEmail) return;
    setSubmitting(true);
    const res = await callResendActivation(inactiveEmail);
    setSubmitting(false);
    if (res?.data?._id) navigate(`/auth/verify/${res.data._id}`);
    else setError(getErrorMessage(res, "Không gửi lại được mã kích hoạt, vui lòng thử lại sau."));
  };

  return (
    <AuthCard
      title="Đăng nhập"
      subtitle={`Chào mừng bạn quay lại ${BRAND.name}`}
      error={error}
      footer={
        <>
          Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
        </>
      }
    >
      <Seo title="Đăng nhập" path="/login" />
      {inactiveEmail && isV2 && (
        <Button block onClick={goActivate} loading={submitting} style={{ marginBottom: 16 }}>
          Gửi lại mã và kích hoạt tài khoản
        </Button>
      )}
      <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item
          label="Email"
          name="username"
          normalize={trimValue}
          rules={[
            { required: true, message: "Vui lòng nhập email" },
            { type: "email", message: "Email không hợp lệ" },
          ]}
        >
          <Input size="large" autoComplete="email" inputMode="email" autoFocus />
        </Form.Item>
        <Form.Item label="Mật khẩu" name="password" rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}>
          <Input.Password size="large" autoComplete="current-password" />
        </Form.Item>
        {/* Quên mật khẩu cần API của backend mới */}
        {isV2 && (
          <div className="auth-card__aside-link">
            <Link to="/quen-mat-khau">Quên mật khẩu?</Link>
          </div>
        )}
        <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
          Đăng nhập
        </Button>
      </Form>
      <Divider plain>hoặc</Divider>
      <Button size="large" block icon={<GoogleOutlined />} onClick={() => callGoogleLogin(callback)}>
        Đăng nhập với Google
      </Button>
    </AuthCard>
  );
};

export default LoginPage;
