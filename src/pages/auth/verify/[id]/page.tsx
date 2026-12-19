import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { App, Button, Form, Input } from "antd";
import { callCheckCode, callResendActivation } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { useIsV2 } from "@/config/backend";
import Seo from "@/components/share/seo";
import { trimValue } from "@/config/format";
import AuthCard from "@/components/auth/auth-card";

/** Kích hoạt tài khoản bằng mã 6 số gửi qua email; có thể yêu cầu gửi lại mã */
const VerifyPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resend, setResend] = useState(false);
  const [resending, setResending] = useState(false);
  const isV2 = useIsV2();

  if (!id || !/^[a-f0-9]{24}$/i.test(id)) return <Navigate to="/register" replace />;

  const onFinish = async ({ code }: { code: string }) => {
    setLoading(true);
    setError(null);
    const res = await callCheckCode(id, code.trim());
    setLoading(false);
    if (res?.data) {
      message.success("Kích hoạt tài khoản thành công, vui lòng đăng nhập");
      navigate("/login", { replace: true });
    } else setError(getErrorMessage(res, "Mã kích hoạt không đúng hoặc đã hết hạn."));
  };

  const onResend = async ({ email }: { email: string }) => {
    setResending(true);
    setError(null);
    const res = await callResendActivation(email.trim());
    setResending(false);
    const code = Number(res?.statusCode);
    if (code >= 200 && code < 300) {
      message.success("Nếu email đúng và tài khoản chưa kích hoạt, mã mới đã được gửi");
      setResend(false);
      // BE trả _id của tài khoản chưa kích hoạt => chuyển đúng trang kích hoạt của tài khoản đó
      if (res.data?._id && res.data._id !== id) navigate(`/auth/verify/${res.data._id}`, { replace: true });
    } else setError(getErrorMessage(res, "Không gửi lại được mã, vui lòng thử lại sau."));
  };

  return (
    <AuthCard
      title="Kích hoạt tài khoản"
      subtitle="Nhập mã 6 số đã được gửi tới email của bạn."
      error={error}
      footer={
        <>
          <Link to="/login">Đăng nhập</Link> · <Link to="/">Trang chủ</Link>
        </>
      }
    >
      <Seo title="Kích hoạt tài khoản" noindex />
      <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item label="Mã kích hoạt" name="code" rules={[{ required: true, pattern: /^\s*\d{4,10}\s*$/, message: "Mã kích hoạt gồm 6 chữ số" }]}>
          <Input size="large" autoComplete="one-time-code" inputMode="numeric" maxLength={10} autoFocus />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large" block loading={loading}>
          Kích hoạt
        </Button>
      </Form>
      {/* gửi lại mã cần API của backend mới */}
      {!isV2 ? null : resend ? (
        <Form layout="vertical" onFinish={onResend} requiredMark={false} style={{ marginTop: 16 }}>
          <Form.Item label="Email đã đăng ký" name="email" normalize={trimValue} rules={[{ required: true, message: "Vui lòng nhập email" }, { type: "email", message: "Email không hợp lệ" }]}>
            <Input size="large" autoComplete="email" inputMode="email" />
          </Form.Item>
          <Button htmlType="submit" block loading={resending}>
            Gửi lại mã
          </Button>
        </Form>
      ) : (
        <Button type="link" block onClick={() => setResend(true)} style={{ marginTop: 8 }}>
          Chưa nhận được mã? Gửi lại
        </Button>
      )}
    </AuthCard>
  );
};

export default VerifyPage;
