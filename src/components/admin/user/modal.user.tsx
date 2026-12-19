import { useState } from "react";
import { ModalForm, ProForm, ProFormDigit, ProFormSelect, ProFormText } from "@ant-design/pro-components";
import { Alert, App, Col, Form, Row } from "antd";
import { useOpenSession } from "@/hooks/use-open-session";
import { callCreateUser, callFetchCompany, callFetchRole, callUpdateUser } from "@/config/api";
import type { IUserPayload } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { useBackendCaps } from "@/config/backend";
import { containsParam } from "@/config/job-query";
import { IUser } from "@/types/backend";
import { DebounceSelect } from "./debouce.select";

interface IProps {
  openModal: boolean;
  setOpenModal: (v: boolean) => void;
  dataInit?: IUser | null;
  setDataInit: (v: any) => void;
  reloadTable: () => void;
}

/** Lựa chọn của ô chọn có tìm kiếm (Select labelInValue) */
export interface ICompanySelect {
  label: string;
  value: string;
  key?: string;
}

/** role / company từ API ({ _id, name } hoặc chỉ là mã) -> lựa chọn của ô chọn */
const toOption = (ref: unknown): ICompanySelect | undefined => {
  if (!ref) return undefined;
  if (typeof ref === "string") return { label: ref, value: ref };
  const r = ref as { _id?: string; name?: string };
  return r._id ? { label: r.name || r._id, value: r._id } : undefined;
};

/**
 * Thêm / sửa người dùng (trang quản trị).
 *  - Backend mới: sửa được mọi trường, công ty không bắt buộc, quản trị đặt lại được mật khẩu.
 *  - Backend cũ: tạo qua /users/post_user và bắt buộc có công ty; khi sửa chỉ nhận họ tên, email, tuổi, địa chỉ
 *    (gửi trường khác sẽ bị từ chối) nên các ô còn lại bị khóa.
 */
const ModalUser = (props: IProps) => {
  // mỗi lần mở là một form mới (form cũ giữ lại giá trị của lần trước => từng tạo nhầm người dùng kèm công ty của người vừa sửa)
  const session = useOpenSession(props.openModal);
  return <UserForm key={session} {...props} />;
};

const UserForm = (props: IProps) => {
  const { openModal, setOpenModal, reloadTable, setDataInit } = props;
  const { message, notification } = App.useApp();
  const [form] = Form.useForm();
  const legacy = useBackendCaps()?.v2 === false;
  // người dùng đang sửa của lần mở này (giữ nguyên cả khi cha đã xóa dataInit lúc modal đang đóng)
  const [dataInit] = useState(props.dataInit);
  const isEdit = !!dataInit?._id;
  const lockExtra = isEdit && legacy;

  const initialValues = isEdit ? { ...dataInit, password: undefined, role: toOption(dataInit?.role), company: toOption(dataInit?.company) } : {};

  const handleReset = () => {
    form.resetFields();
    setDataInit(null);
    setOpenModal(false);
  };

  const submitUser = async (values: any) => {
    const { name, email, password, address, age, gender } = values;
    const role: string | undefined = values.role?.value;
    const company = values.company?.value ? { _id: String(values.company.value), name: String(values.company.label ?? "") } : undefined;

    let payload: IUserPayload;
    if (!isEdit) payload = { name, email, password, age, gender, address, role, company };
    else if (legacy) payload = { name, email, age, address };
    // company: null = gỡ người dùng khỏi công ty; mật khẩu bỏ trống = giữ nguyên
    else payload = { name, email, age, gender, address, role, company: company ?? null, password: password || undefined };

    const res = isEdit ? await callUpdateUser(payload, dataInit!._id as string) : await callCreateUser(payload);
    if (res.data) {
      message.success(isEdit ? "Cập nhật người dùng thành công" : "Thêm người dùng thành công");
      handleReset();
      reloadTable();
      return;
    }
    notification.error({ message: "Có lỗi xảy ra", description: getErrorMessage(res) });
  };

  const toOptions = (list: { _id?: string; name?: string }[]): ICompanySelect[] =>
    list.filter((item) => item._id).map((item) => ({ label: item.name ?? "", value: item._id as string }));

  const searchQuery = (name: string) => `current=1&pageSize=100&${containsParam("name", name, !legacy)}`;

  async function fetchCompanyList(name: string): Promise<ICompanySelect[]> {
    const res = await callFetchCompany(searchQuery(name));
    return res?.data ? toOptions(res.data.result) : [];
  }

  async function fetchRoleList(name: string): Promise<ICompanySelect[]> {
    const res = await callFetchRole(searchQuery(name));
    return res?.data ? toOptions(res.data.result) : [];
  }

  return (
    <ModalForm
      title={isEdit ? "Cập nhật người dùng" : "Thêm người dùng"}
      open={openModal}
      modalProps={{
        onCancel: handleReset,
        afterClose: handleReset,
        destroyOnClose: true,
        width: "min(900px, 100%)",
        keyboard: false,
        maskClosable: false,
        okText: isEdit ? "Cập nhật" : "Tạo mới",
        cancelText: "Hủy",
      }}
      scrollToFirstError
      preserve={false}
      form={form}
      onFinish={submitUser}
      initialValues={initialValues}
    >
      {lockExtra && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="Máy chủ hiện tại chỉ cho sửa họ tên, email, tuổi và địa chỉ. Giới tính, vai trò, công ty sửa được sau khi nâng cấp máy chủ."
        />
      )}
      <Row gutter={16}>
        <Col lg={12} md={12} sm={24} xs={24}>
          <ProFormText
            label="Email"
            name="email"
            rules={[
              { required: true, message: "Vui lòng không bỏ trống" },
              { type: "email", message: "Vui lòng nhập email hợp lệ" },
            ]}
            placeholder="Nhập email"
          />
        </Col>
        <Col lg={12} md={12} sm={24} xs={24}>
          <ProFormText.Password
            disabled={lockExtra}
            label={isEdit ? "Mật khẩu mới" : "Mật khẩu"}
            name="password"
            rules={[
              { required: !isEdit, message: "Vui lòng không bỏ trống" },
              { min: 6, message: "Mật khẩu tối thiểu 6 ký tự" },
            ]}
            placeholder={isEdit ? (legacy ? "Máy chủ hiện tại chưa hỗ trợ đặt lại" : "Bỏ trống nếu không đổi") : "Nhập mật khẩu"}
            fieldProps={{ autoComplete: "new-password" }}
          />
        </Col>
        <Col lg={6} md={6} sm={24} xs={24}>
          <ProFormText label="Tên hiển thị" name="name" rules={[{ required: true, message: "Vui lòng không bỏ trống" }]} placeholder="Nhập tên hiển thị" />
        </Col>
        <Col lg={6} md={6} sm={24} xs={24}>
          <ProFormDigit label="Tuổi" name="age" min={0} max={150} fieldProps={{ precision: 0 }} rules={[{ required: true, message: "Vui lòng không bỏ trống" }]} placeholder="Nhập tuổi" />
        </Col>
        <Col lg={6} md={6} sm={24} xs={24}>
          <ProFormSelect
            name="gender"
            label="Giới tính"
            disabled={lockExtra}
            valueEnum={{ MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác" }}
            placeholder="Chọn giới tính"
            rules={[{ required: !lockExtra, message: "Vui lòng chọn giới tính" }]}
          />
        </Col>
        <Col lg={6} md={6} sm={24} xs={24}>
          <ProForm.Item name="role" label="Vai trò" rules={[{ required: !lockExtra, message: "Vui lòng chọn vai trò" }]}>
            <DebounceSelect allowClear showSearch disabled={lockExtra} placeholder="Chọn vai trò" fetchOptions={fetchRoleList} style={{ width: "100%" }} />
          </ProForm.Item>
        </Col>
        <Col lg={12} md={12} sm={24} xs={24}>
          <ProForm.Item
            name="company"
            label="Thuộc công ty"
            // backend cũ bắt buộc có công ty khi tạo; backend mới thì ứng viên / quản trị không cần
            rules={[{ required: legacy && !isEdit, message: "Vui lòng chọn công ty" }]}
            extra={legacy ? undefined : "Chỉ cần chọn cho tài khoản nhà tuyển dụng."}
          >
            <DebounceSelect allowClear showSearch disabled={lockExtra} placeholder="Tìm công ty" fetchOptions={fetchCompanyList} style={{ width: "100%" }} />
          </ProForm.Item>
        </Col>
        <Col lg={12} md={12} sm={24} xs={24}>
          <ProFormText label="Địa chỉ" name="address" rules={[{ required: true, message: "Vui lòng không bỏ trống" }]} placeholder="Nhập địa chỉ" />
        </Col>
      </Row>
    </ModalForm>
  );
};

export default ModalUser;
