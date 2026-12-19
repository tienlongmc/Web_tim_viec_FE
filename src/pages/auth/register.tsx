import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Form, Input, InputNumber, Select } from "antd";
import { callRegister } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import Seo from "@/components/share/seo";
import { trimValue } from "@/config/format";
import AuthCard from "@/components/auth/auth-card";

interface IRegisterForm {
  name: string;
  email: string;
  password: string;
  confirm: string;
  age: number;
  gender: string;
  address: string;
}

const RegisterPage = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async (v: IRegisterForm) => {
    setSubmitting(true);
    setError(null);
    const res = await callRegister(v.name.trim(), v.email.trim(), v.password, Number(v.age), v.gender, v.address.trim());
    setSubmitting(false);
    if (res?.data?._id) navigate(`/auth/verify/${res.data._id}`);
    else setError(getErrorMessage(res, "Đăng ký thất bại, vui lòng thử lại."));
  };

  return (
    <AuthCard
      wide
      title="Đăng ký tài khoản"
      subtitle="Tạo tài khoản để ứng tuyển và lưu việc làm"
      error={error}
      footer={
        <>
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </>
      }
    >
      <Seo title="Đăng ký tài khoản" path="/register" />
      <Form<IRegisterForm> layout="vertical" onFinish={onFinish} requiredMark={false} scrollToFirstError>
        <Form.Item label="Họ và tên" name="name" rules={[{ required: true, whitespace: true, message: "Vui lòng nhập họ và tên" }, { max: 100, message: "Tối đa 100 ký tự" }]}>
          <Input size="large" autoComplete="name" />
        </Form.Item>
        <Form.Item label="Email" name="email" normalize={trimValue} rules={[{ required: true, message: "Vui lòng nhập email" }, { type: "email", message: "Email không hợp lệ" }]}>
          <Input size="large" autoComplete="email" inputMode="email" />
        </Form.Item>
        <Form.Item
          label="Mật khẩu"
          name="password"
          hasFeedback
          rules={[
            { required: true, message: "Vui lòng nhập mật khẩu" },
            { min: 6, message: "Mật khẩu tối thiểu 6 ký tự" },
          ]}
        >
          <Input.Password size="large" autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          label="Nhập lại mật khẩu"
          name="confirm"
          dependencies={["password"]}
          hasFeedback
          rules={[
            { required: true, message: "Vui lòng nhập lại mật khẩu" },
            ({ getFieldValue }) => ({
              validator: (_, v) => (!v || v === getFieldValue("password") ? Promise.resolve() : Promise.reject(new Error("Mật khẩu nhập lại không khớp"))),
            }),
          ]}
        >
          <Input.Password size="large" autoComplete="new-password" />
        </Form.Item>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Form.Item label="Tuổi" name="age" rules={[{ required: true, message: "Vui lòng nhập tuổi" }, { type: "number", min: 15, max: 80, message: "Tuổi từ 15 đến 80" }]}>
            <InputNumber size="large" style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item label="Giới tính" name="gender" rules={[{ required: true, message: "Vui lòng chọn giới tính" }]}>
            <Select
              size="large"
              options={[
                { value: "MALE", label: "Nam" },
                { value: "FEMALE", label: "Nữ" },
                { value: "OTHER", label: "Khác" },
              ]}
            />
          </Form.Item>
        </div>
        <Form.Item label="Địa chỉ" name="address" rules={[{ required: true, whitespace: true, message: "Vui lòng nhập địa chỉ" }]}>
          <Input size="large" autoComplete="street-address" />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
          Đăng ký
        </Button>
      </Form>
    </AuthCard>
  );
};

export default RegisterPage;
