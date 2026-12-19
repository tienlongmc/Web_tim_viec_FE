import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, App, Avatar, Button, Form, Input, InputNumber, List, Select, Skeleton, Tabs, Upload } from "antd";
import { DeleteOutlined, UploadOutlined, UserOutlined } from "@ant-design/icons";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setUserLoginInfo } from "@/redux/slice/accountSlide";
import { callChangePassword, callGetSubscriberSkills, callUpdateProfile, callUpdateSubscriber, callUploadSingleFile } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { errorMessage, profileQuery } from "@/config/queries";
import { queryClient } from "@/config/query-client";
import { backendFileUrl } from "@/config/env";
import { SKILLS } from "@/config/job-options";
import { validateCvFile } from "@/components/client/modal/apply.modal";
import type { ICvItem, IUserProfile } from "@/types/backend";
import Seo from "@/components/share/seo";

const PHONE = /^(0|\+84)\d{9,10}$/;
const IMAGE_MAX = 2 * 1024 * 1024;
const MAX_CVS = 10;

const ok = (res: { statusCode?: number | string } | undefined) => Number(res?.statusCode) >= 200 && Number(res?.statusCode) < 300;

interface IProfileForm {
  name: string;
  email?: string;
  phone?: string;
  age?: number | null;
  gender?: string;
  address?: string;
  skills?: string[];
  expectedSalary?: number | null;
  experience?: string;
  education?: string;
}

/** Thông tin cá nhân + kỹ năng + kho CV (GET/PATCH /users/profile) */
const InfoForm = () => {
  const user = useAppSelector((s) => s.account.user);
  const dispatch = useAppDispatch();
  const { message } = App.useApp();
  const [form] = Form.useForm<IProfileForm>();
  const [saving, setSaving] = useState(false);
  const [cvs, setCvs] = useState<ICvItem[]>([]);
  const [avatar, setAvatar] = useState<string>("");
  const [dirtyFiles, setDirtyFiles] = useState(false);
  const { data: profile, isPending, isError, error, refetch } = useQuery(profileQuery());

  useEffect(() => {
    if (!profile) return;
    form.setFieldsValue({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      age: profile.age,
      gender: profile.gender,
      address: profile.address,
      skills: profile.skills ?? [],
      expectedSalary: profile.expectedSalary,
      experience: profile.experience,
      education: profile.education,
    });
    setCvs(profile.cvs ?? []);
    setAvatar(profile.avatar ?? "");
    setDirtyFiles(false);
  }, [profile, form]);

  const save = async (v: IProfileForm) => {
    setSaving(true);
    // chỉ gửi đúng các trường BE cho phép (UpdateProfileDto)
    const payload: Partial<Record<keyof IUserProfile, unknown>> = {
      name: v.name.trim(),
      phone: v.phone?.trim() ?? "",
      age: v.age ?? null,
      gender: v.gender,
      address: v.address?.trim() ?? "",
      skills: v.skills ?? [],
      expectedSalary: v.expectedSalary ?? null,
      experience: v.experience ?? "",
      education: v.education ?? "",
      avatar,
      cvs,
    };
    const res = await callUpdateProfile(payload);
    setSaving(false);
    if (ok(res) && res.data) {
      message.success("Đã cập nhật hồ sơ");
      queryClient.setQueryData(profileQuery().queryKey, res.data);
      dispatch(setUserLoginInfo({ ...user, name: res.data.name, age: res.data.age ?? user.age, address: res.data.address ?? user.address, avatar: res.data.avatar ?? "" }));
    } else message.error(getErrorMessage(res, "Cập nhật hồ sơ thất bại"));
  };

  if (isPending) return <Skeleton active avatar paragraph={{ rows: 10 }} />;
  if (isError)
    return (
      <Alert
        type="error"
        showIcon
        message={errorMessage(error, "Không tải được hồ sơ.")}
        action={
          <Button size="small" onClick={() => refetch()}>
            Thử lại
          </Button>
        }
      />
    );

  return (
    <Form form={form} layout="vertical" onFinish={save} className="profile-form" scrollToFirstError requiredMark="optional">
      <div className="profile-avatar">
        <Avatar size={72} src={backendFileUrl("avatar", avatar) || undefined} icon={<UserOutlined />} />
        <Upload
          showUploadList={false}
          accept=".jpg,.jpeg,.png,.webp"
          beforeUpload={(file) => {
            if (!/\.(jpe?g|png|webp)$/i.test(file.name)) {
              message.error("Ảnh đại diện phải là .jpg, .png hoặc .webp");
              return Upload.LIST_IGNORE;
            }
            if (file.size > IMAGE_MAX) {
              message.error("Ảnh đại diện phải nhỏ hơn 2MB");
              return Upload.LIST_IGNORE;
            }
            return true;
          }}
          customRequest={async ({ file, onSuccess, onError }) => {
            const res = await callUploadSingleFile(file as Blob, "avatar");
            if (res?.data?.fileName) {
              setAvatar(res.data.fileName);
              setDirtyFiles(true);
              onSuccess?.("ok");
            } else {
              message.error(getErrorMessage(res, "Tải ảnh thất bại"));
              onError?.(new Error("upload"));
            }
          }}
        >
          <Button icon={<UploadOutlined />}>Đổi ảnh đại diện</Button>
        </Upload>
      </div>

      <div className="form-grid">
        <Form.Item label="Họ và tên" name="name" rules={[{ required: true, whitespace: true, message: "Vui lòng nhập họ và tên" }, { max: 100, message: "Tối đa 100 ký tự" }]}>
          <Input autoComplete="name" />
        </Form.Item>
        <Form.Item label="Email" name="email" tooltip="Email đăng nhập, không đổi được">
          <Input disabled />
        </Form.Item>
        <Form.Item label="Số điện thoại" name="phone" rules={[{ pattern: PHONE, message: "Số điện thoại không hợp lệ (VD: 0912345678)" }]}>
          <Input autoComplete="tel" inputMode="tel" maxLength={13} />
        </Form.Item>
        <Form.Item label="Tuổi" name="age" rules={[{ type: "number", min: 15, max: 80, message: "Tuổi từ 15 đến 80" }]}>
          <InputNumber style={{ width: "100%" }} inputMode="numeric" precision={0} />
        </Form.Item>
        <Form.Item label="Giới tính" name="gender">
          <Select
            allowClear
            options={[
              { value: "MALE", label: "Nam" },
              { value: "FEMALE", label: "Nữ" },
              { value: "OTHER", label: "Khác" },
            ]}
          />
        </Form.Item>
        <Form.Item label="Mức lương mong muốn (VND/tháng)" name="expectedSalary" rules={[{ type: "number", min: 0, message: "Không được âm" }]}>
          <InputNumber<number>
            style={{ width: "100%" }}
            step={1_000_000}
            inputMode="numeric"
            formatter={(v) => `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
            parser={(v) => Number((v ?? "").replace(/\D/g, ""))}
          />
        </Form.Item>
      </div>
      <Form.Item label="Địa chỉ" name="address" rules={[{ max: 300, message: "Tối đa 300 ký tự" }]}>
        <Input autoComplete="street-address" />
      </Form.Item>
      <Form.Item label="Kỹ năng" name="skills" rules={[{ type: "array", max: 50, message: "Tối đa 50 kỹ năng" }]}>
        <Select mode="tags" options={SKILLS} placeholder="Chọn hoặc nhập kỹ năng rồi Enter" tokenSeparators={[","]} maxTagTextLength={50} />
      </Form.Item>
      <Form.Item label="Kinh nghiệm làm việc" name="experience">
        <Input.TextArea rows={4} showCount maxLength={10000} placeholder="Công ty, vị trí, thời gian, thành tích nổi bật..." />
      </Form.Item>
      <Form.Item label="Học vấn" name="education">
        <Input.TextArea rows={3} showCount maxLength={5000} placeholder="Trường, chuyên ngành, năm tốt nghiệp, chứng chỉ..." />
      </Form.Item>

      <Form.Item label={`CV của tôi (${cvs.length}/${MAX_CVS})`} extra="CV lưu ở đây có thể chọn nhanh khi ứng tuyển.">
        <List
          bordered
          size="small"
          dataSource={cvs}
          locale={{ emptyText: "Chưa có CV nào" }}
          renderItem={(cv) => (
            <List.Item
              actions={[
                <a key="v" href={backendFileUrl("resume", cv.url)} target="_blank" rel="noopener noreferrer">
                  Xem
                </a>,
                <Button
                  key="d"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  aria-label={`Xóa ${cv.name}`}
                  onClick={() => {
                    setCvs((l) => l.filter((x) => x.url !== cv.url));
                    setDirtyFiles(true);
                  }}
                />,
              ]}
            >
              <span className="ellipsis">{cv.name}</span>
            </List.Item>
          )}
        />
        <Upload
          showUploadList={false}
          accept=".pdf,.doc,.docx"
          disabled={cvs.length >= MAX_CVS}
          beforeUpload={(file) => {
            const err = validateCvFile(file);
            if (err) {
              message.error(err);
              return Upload.LIST_IGNORE;
            }
            return true;
          }}
          customRequest={async ({ file, onSuccess, onError }) => {
            const res = await callUploadSingleFile(file as Blob, "resume");
            if (res?.data?.fileName) {
              const fileName = res.data.fileName;
              setCvs((l) => [...l, { name: (file as File).name.slice(0, 200), url: fileName }]);
              setDirtyFiles(true);
              onSuccess?.("ok");
            } else {
              message.error(getErrorMessage(res, "Tải CV thất bại"));
              onError?.(new Error("upload"));
            }
          }}
        >
          <Button icon={<UploadOutlined />} style={{ marginTop: 8 }} disabled={cvs.length >= MAX_CVS}>
            Thêm CV (.pdf, .doc, .docx, tối đa 5MB)
          </Button>
        </Upload>
      </Form.Item>
      {dirtyFiles && <Alert type="warning" showIcon message='Bạn vừa đổi ảnh / CV. Bấm "Lưu hồ sơ" để lưu lại.' style={{ marginBottom: 12 }} />}
      <Button type="primary" htmlType="submit" size="large" loading={saving}>
        Lưu hồ sơ
      </Button>
    </Form>
  );
};

/** Nhận việc làm mới qua email theo kỹ năng (module subscribers) */
const JobAlertForm = () => {
  const user = useAppSelector((s) => s.account.user);
  const { message } = App.useApp();
  const [form] = Form.useForm<{ skills: string[] }>();
  const [saving, setSaving] = useState(false);
  const { data, isPending } = useQuery({
    queryKey: ["me", "subscriber"],
    queryFn: async () => {
      const res = await callGetSubscriberSkills();
      return { skills: res?.data?.skills ?? [] };
    },
    staleTime: 0,
  });

  useEffect(() => {
    if (data) form.setFieldsValue({ skills: data.skills });
  }, [data, form]);

  const save = async ({ skills }: { skills: string[] }) => {
    setSaving(true);
    const res = await callUpdateSubscriber({ email: user.email, name: user.name, skills: skills ?? [] });
    setSaving(false);
    if (ok(res)) message.success(skills?.length ? "Đã lưu. Việc làm phù hợp sẽ được gửi qua email." : "Đã tắt nhận việc qua email");
    else message.error(getErrorMessage(res, "Lưu đăng ký thất bại"));
  };

  if (isPending) return <Skeleton active paragraph={{ rows: 2 }} />;
  return (
    <Form form={form} layout="vertical" onFinish={save} style={{ maxWidth: 560 }}>
      <p className="muted">
        Chọn kỹ năng bạn quan tâm, hệ thống sẽ gửi việc làm mới phù hợp tới <b>{user.email}</b>. Bỏ trống rồi lưu để tắt.
      </p>
      <Form.Item label="Kỹ năng quan tâm" name="skills" rules={[{ type: "array", max: 50, message: "Tối đa 50 kỹ năng" }]}>
        <Select mode="multiple" allowClear options={SKILLS} placeholder="Chọn kỹ năng" optionFilterProp="label" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={saving}>
        Lưu
      </Button>
    </Form>
  );
};

const PasswordForm = () => {
  const user = useAppSelector((s) => s.account.user);
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const onFinish = async (v: { oldPassword: string; newPassword: string }) => {
    setLoading(true);
    const res = await callChangePassword(user._id, v.oldPassword, v.newPassword);
    setLoading(false);
    if (ok(res)) {
      message.success("Đổi mật khẩu thành công");
      form.resetFields();
    } else message.error(getErrorMessage(res, "Đổi mật khẩu thất bại"));
  };
  return (
    <Form form={form} layout="vertical" onFinish={onFinish} style={{ maxWidth: 420 }}>
      <Form.Item label="Mật khẩu hiện tại" name="oldPassword" rules={[{ required: true, message: "Vui lòng nhập mật khẩu hiện tại" }]}>
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      <Form.Item
        label="Mật khẩu mới"
        name="newPassword"
        rules={[
          { required: true, message: "Vui lòng nhập mật khẩu mới" },
          { min: 6, message: "Tối thiểu 6 ký tự" },
          { max: 72, message: "Tối đa 72 ký tự" },
        ]}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Form.Item
        label="Nhập lại mật khẩu mới"
        name="confirm"
        dependencies={["newPassword"]}
        rules={[
          { required: true, message: "Vui lòng nhập lại mật khẩu" },
          ({ getFieldValue }) => ({
            validator: (_, value) =>
              !value || value === getFieldValue("newPassword") ? Promise.resolve() : Promise.reject(new Error("Mật khẩu nhập lại không khớp")),
          }),
        ]}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={loading}>
        Đổi mật khẩu
      </Button>
    </Form>
  );
};

const ProfilePage = () => (
  <div className="site-container">
    <Seo title="Hồ sơ của tôi" noindex />
    <div className="page-head">
      <h1>Hồ sơ của tôi</h1>
      <p>Hồ sơ đầy đủ giúp nhà tuyển dụng đánh giá bạn nhanh hơn.</p>
    </div>
    <div className="card">
      <Tabs
        destroyInactiveTabPane
        items={[
          { key: "info", label: "Thông tin & CV", children: <InfoForm /> },
          { key: "alert", label: "Nhận việc qua email", children: <JobAlertForm /> },
          { key: "password", label: "Đổi mật khẩu", children: <PasswordForm /> },
        ]}
      />
    </div>
  </div>
);

export default ProfilePage;
