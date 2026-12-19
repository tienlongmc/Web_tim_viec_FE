import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Divider, Form, Input } from "antd";
import { GoogleOutlined } from "@ant-design/icons";
import { callGoogleLogin, callLogin } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { setAccessToken } from "@/config/token";
import { safeRedirect } from "@/config/safe-redirect";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setUserLoginInfo } from "@/redux/slice/accountSlide";
import { BRAND } from "@/config/brand";
import Seo from "@/components/share/seo";
import AuthCard from "@/components/auth/auth-card";

const LoginPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [sp] = useSearchParams();
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);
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
    const res = await callLogin(username.trim(), password);
    setSubmitting(false);
    if (res?.data?.access_token) {
      setAccessToken(res.data.access_token);
      dispatch(setUserLoginInfo(res.data.user));
      navigate(callback, { replace: true });
    } else {
      setError(getErrorMessage(res, "Email hoặc mật khẩu không đúng."));
    }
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
      <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item
          label="Email"
          name="username"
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
        <div className="auth-card__aside-link">
          <Link to="/quen-mat-khau">Quên mật khẩu?</Link>
        </div>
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
