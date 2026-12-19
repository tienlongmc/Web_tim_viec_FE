import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { App, Button, Form, Input } from "antd";
import { callForgotPassword, callResetPassword } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import Seo from "@/components/share/seo";
import { trimValue } from "@/config/format";
import AuthCard from "@/components/auth/auth-card";

/** Quên mật khẩu: B1 nhập email nhận mã 6 số; B2 nhập mã + mật khẩu mới */
const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendCode = async ({ email: e }: { email: string }) => {
    setLoading(true);
    setError(null);
    const res = await callForgotPassword(e.trim());
    setLoading(false);
    if (Number(res?.statusCode) >= 200 && Number(res?.statusCode) < 300) setEmail(e.trim());
    else setError(getErrorMessage(res, "Không gửi được mã, vui lòng thử lại."));
  };

  const reset = async (v: { code: string; password: string }) => {
    if (!email) return;
    setLoading(true);
    setError(null);
    const res = await callResetPassword(email, v.code.trim(), v.password);
    setLoading(false);
    if (Number(res?.statusCode) >= 200 && Number(res?.statusCode) < 300) {
      message.success("Đặt lại mật khẩu thành công, vui lòng đăng nhập");
      navigate("/login", { replace: true });
    } else setError(getErrorMessage(res, "Mã không đúng hoặc đã hết hạn."));
  };

  return (
    <AuthCard
      title="Quên mật khẩu"
      subtitle={email ? `Nhập mã 6 số đã gửi tới ${email} (hiệu lực 15 phút).` : "Nhập email đăng ký để nhận mã đặt lại mật khẩu."}
      error={error}
      footer={<Link to="/login">Quay lại đăng nhập</Link>}
    >
      <Seo title="Quên mật khẩu" path="/quen-mat-khau" />
      {!email ? (
        <Form layout="vertical" onFinish={sendCode} requiredMark={false}>
          <Form.Item label="Email" name="email" normalize={trimValue} rules={[{ required: true, message: "Vui lòng nhập email" }, { type: "email", message: "Email không hợp lệ" }]}>
            <Input size="large" autoComplete="email" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            Gửi mã
          </Button>
        </Form>
      ) : (
        <Form layout="vertical" onFinish={reset} requiredMark={false}>
          <Form.Item label="Mã xác nhận" name="code" rules={[{ required: true, pattern: /^\d{6}$/, message: "Mã gồm 6 chữ số" }]}>
            <Input size="large" inputMode="numeric" maxLength={6} autoComplete="one-time-code" />
          </Form.Item>
          <Form.Item label="Mật khẩu mới" name="password" rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }, { min: 6, message: "Tối thiểu 6 ký tự" }]}>
            <Input.Password size="large" autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            label="Nhập lại mật khẩu"
            name="confirm"
            dependencies={["password"]}
            rules={[
              { required: true, message: "Vui lòng nhập lại mật khẩu" },
              ({ getFieldValue }) => ({
                validator: (_, v) => (!v || v === getFieldValue("password") ? Promise.resolve() : Promise.reject(new Error("Mật khẩu nhập lại không khớp"))),
              }),
            ]}
          >
            <Input.Password size="large" autoComplete="new-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            Đặt lại mật khẩu
          </Button>
          <Button type="link" block onClick={() => setEmail(null)}>
            Gửi lại mã
          </Button>
        </Form>
      )}
    </AuthCard>
  );
};

export default ForgotPasswordPage;
