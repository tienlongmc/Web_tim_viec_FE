import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, App, Breadcrumb, Col, Divider, Form, Row, Skeleton } from "antd";
import type { FormInstance } from "antd";
import {
  FooterToolbar,
  ProForm,
  ProFormDatePicker,
  ProFormDigit,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
} from "@ant-design/pro-components";
import { CheckSquareOutlined } from "@ant-design/icons";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import styles from "styles/admin.module.scss";
import { DebounceSelect } from "../user/debouce.select";
import { ICompanySelect } from "../user/modal.user";
import { callCreateJob, callFetchCompany, callFetchCompanyById, callFetchJobById, callUpdateJob } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { ensureCaps, useBackendCaps } from "@/config/backend";
import { CATEGORIES, LEVELS, LOCATIONS, SKILLS, WORK_TYPES } from "@/config/job-options";
import { containsParam } from "@/config/job-query";
import { getAppRole } from "@/config/roles";
import { useAppSelector } from "@/redux/hooks";
import type { IJob } from "@/types/backend";

dayjs.extend(customParseFormat);

const SEP = "@#$";
const toDate = (v: unknown) => {
  if (!v) return undefined;
  if (typeof v === "string" && /^\d{2}\/\d{2}\/\d{4}$/.test(v)) return dayjs(v, "DD/MM/YYYY").toDate();
  return dayjs(v as string).toDate();
};
/** Quill để lại "<p><br></p>" khi ô soạn thảo trống */
const isEmptyHtml = (html: string) => !html || !html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
const money = {
  addonAfter: "đ",
  formatter: (v: number | string | undefined) => `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, "."),
  parser: (v: string | undefined) => Number((v || "").replace(/\./g, "")),
};

/**
 * Tạo / sửa tin tuyển dụng (admin, nhà tuyển dụng).
 * Backend mới: có ngành nghề, hình thức, kinh nghiệm, khoảng lương / thỏa thuận, yêu cầu, quyền lợi.
 * Backend cũ: chỉ nhận các trường cũ (gửi trường lạ sẽ bị từ chối) => form tự rút gọn.
 */
const ViewUpsertJob = () => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [sp] = useSearchParams();
  const id = sp.get("id");
  const caps = useBackendCaps();
  const v2 = caps?.v2 === true;
  const user = useAppSelector((s) => s.account.user);
  const isEmployer = getAppRole(user.role) === "employer" && !!user.company?._id;
  const [form] = Form.useForm();
  const [dataUpdate, setDataUpdate] = useState<IJob | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);
  /** Logo công ty của nhà tuyển dụng (để thẻ việc làm hiển thị đúng logo) */
  const [ownLogo, setOwnLogo] = useState<string | undefined>();

  useEffect(() => {
    void ensureCaps();
  }, []);

  useEffect(() => {
    if (!isEmployer) return;
    (async () => {
      const res = await callFetchCompanyById(user.company._id);
      if (res?.data?.logo) setOwnLogo(res.data.logo);
    })();
  }, [isEmployer, user.company?._id]);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const res = await callFetchJobById(id);
      const job = res?.data as IJob | undefined;
      if (job && typeof job === "object" && job._id) {
        setDataUpdate(job);
        form.setFieldsValue({
          ...job,
          description: job.description ?? "",
          requirements: job.requirements ?? "",
          benefits: job.benefits ?? "",
          // tin cũ chỉ có 1 mức lương
          salaryMin: job.salaryMin ?? (job.salaryMax ? undefined : job.salary || undefined),
          startDate: job.startDate ? dayjs(job.startDate) : undefined,
          endDate: job.endDate ? dayjs(job.endDate) : undefined,
          company: { label: job.company?.name, value: `${job.company?._id}${SEP}${job.company?.logo}`, key: job.company?._id },
        });
      } else setError("Không tìm thấy tin tuyển dụng");
      setLoading(false);
    })();
    return () => form.resetFields();
  }, [id, form]);

  async function fetchCompanyList(name: string): Promise<ICompanySelect[]> {
    const { v2: isV2 } = await ensureCaps();
    const res = await callFetchCompany(`current=1&pageSize=50&${containsParam("name", name, isV2)}`);
    return (res?.data?.result ?? []).map((item) => ({ label: item.name as string, value: `${item._id}${SEP}${item.logo}` }));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onFinish = async (values: any) => {
    setError(null);
    const description: string = values.description ?? "";
    const requirements: string = values.requirements ?? "";
    const benefits: string = values.benefits ?? "";
    if (isEmptyHtml(description)) {
      setError("Vui lòng nhập mô tả công việc");
      return;
    }
    let company: IJob["company"];
    if (isEmployer) {
      company = { _id: user.company._id, name: user.company.name, logo: ownLogo ?? dataUpdate?.company?.logo };
    } else {
      const [cid, logo] = String(values.company?.value ?? "").split(SEP);
      company = { _id: cid, name: String(values.company?.label ?? ""), logo: logo && logo !== "undefined" ? logo : undefined };
    }
    if (!company?._id) {
      setError("Vui lòng chọn công ty");
      return;
    }

    // các trường có ở cả 2 bản backend
    const base = {
      name: String(values.name).trim(),
      skills: values.skills,
      company,
      location: values.location,
      quantity: values.quantity,
      level: values.level,
      description,
      startDate: toDate(values.startDate),
      endDate: toDate(values.endDate),
      isActive: !!values.isActive,
    };

    const { v2: isV2 } = await ensureCaps();
    let job: Record<string, unknown>;
    if (isV2) {
      const negotiable = !!values.salaryNegotiable;
      // null = xóa giá trị cũ ở backend (khi chuyển sang "thỏa thuận" hoặc bỏ trống)
      const salaryMin: number | null = negotiable ? null : values.salaryMin || null;
      const salaryMax: number | null = negotiable ? null : values.salaryMax || null;
      job = {
        ...base,
        category: values.category,
        workType: values.workType,
        experience: values.experience ?? 0,
        salaryNegotiable: negotiable,
        salaryMin,
        salaryMax,
        // giữ trường cũ để sắp xếp / lọc theo lương hoạt động với mọi tin
        salary: negotiable ? 0 : salaryMax || salaryMin || 0,
        requirements: isEmptyHtml(requirements) ? "" : requirements,
        benefits: isEmptyHtml(benefits) ? "" : benefits,
      };
    } else {
      // backend cũ bắt buộc company.logo và chỉ nhận đúng các trường cũ
      job = { ...base, company: { ...company, logo: company.logo || "default.png" }, salary: values.salaryMin || 0 };
    }

    const payload = job as unknown as IJob;
    const res = dataUpdate?._id ? await callUpdateJob(payload, dataUpdate._id) : await callCreateJob(payload);
    if (res?.data) {
      message.success(dataUpdate?._id ? "Đã cập nhật tin tuyển dụng" : "Đã đăng tin tuyển dụng");
      navigate("/admin/job");
    } else setError(getErrorMessage(res, "Lưu tin tuyển dụng thất bại"));
  };

  if (loading || !caps) return <Skeleton active paragraph={{ rows: 12 }} />;

  return (
    <div className={styles["upsert-job-container"]}>
      <div className={styles["title"]}>
        <Breadcrumb
          separator=">"
          items={[{ title: <Link to="/admin/job">Quản lý tin tuyển dụng</Link> }, { title: dataUpdate?._id ? "Sửa tin" : "Đăng tin mới" }]}
        />
      </div>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <ProForm
        form={form}
        onFinish={onFinish}
        scrollToFirstError
        submitter={{
          searchConfig: { resetText: "Hủy", submitText: dataUpdate?._id ? "Cập nhật tin" : "Đăng tin" },
          onReset: () => navigate("/admin/job"),
          render: (_: unknown, dom: React.ReactNode) => <FooterToolbar>{dom}</FooterToolbar>,
          submitButtonProps: { icon: <CheckSquareOutlined /> },
        }}
      >
        <Row gutter={[20, 0]}>
          <Col span={24} md={12}>
            <ProFormText
              label="Tiêu đề tin"
              name="name"
              rules={[
                { required: true, whitespace: true, message: "Vui lòng nhập tiêu đề" },
                { max: 200, message: "Tối đa 200 ký tự" },
              ]}
              placeholder="VD: Nhân viên kinh doanh phần mềm"
            />
          </Col>
          <Col span={24} md={12}>
            {isEmployer ? (
              <ProForm.Item label="Công ty">
                <ProFormText fieldProps={{ value: user.company.name }} disabled noStyle />
              </ProForm.Item>
            ) : (
              <ProForm.Item name="company" label="Công ty" rules={[{ required: true, message: "Vui lòng chọn công ty" }]}>
                <DebounceSelect allowClear showSearch placeholder="Tìm công ty" fetchOptions={fetchCompanyList} style={{ width: "100%" }} />
              </ProForm.Item>
            )}
          </Col>
          {v2 && (
            <Col span={24} md={8}>
              <ProFormSelect name="category" label="Ngành nghề" options={CATEGORIES} rules={[{ required: true, message: "Vui lòng chọn ngành nghề" }]} showSearch />
            </Col>
          )}
          <Col span={24} md={v2 ? 8 : 12}>
            <ProFormSelect
              name="skills"
              label="Kỹ năng"
              options={SKILLS}
              mode="tags"
              rules={[{ required: true, message: "Vui lòng chọn ít nhất 1 kỹ năng" }]}
              placeholder="Chọn hoặc nhập kỹ năng"
            />
          </Col>
          <Col span={24} md={v2 ? 8 : 12}>
            <ProFormSelect name="location" label="Địa điểm" options={LOCATIONS} showSearch rules={[{ required: true, message: "Vui lòng chọn địa điểm" }]} />
          </Col>
          <Col span={24} md={6}>
            <ProFormSelect name="level" label="Cấp bậc" options={LEVELS} rules={[{ required: true, message: "Vui lòng chọn cấp bậc" }]} />
          </Col>
          {v2 && (
            <>
              <Col span={24} md={6}>
                <ProFormSelect name="workType" label="Hình thức" options={WORK_TYPES} initialValue="FULL_TIME" rules={[{ required: true, message: "Vui lòng chọn hình thức" }]} />
              </Col>
              <Col span={12} md={6}>
                <ProFormDigit label="Kinh nghiệm (năm)" name="experience" min={0} max={40} initialValue={0} />
              </Col>
            </>
          )}
          <Col span={12} md={6}>
            <ProFormDigit label="Số lượng tuyển" name="quantity" min={1} rules={[{ required: true, message: "Vui lòng nhập số lượng" }]} />
          </Col>
          {v2 ? (
            <>
              <Col span={24} md={6}>
                <ProFormSwitch label="Lương thỏa thuận" name="salaryNegotiable" initialValue={false} />
              </Col>
              <Form.Item noStyle shouldUpdate={(a, b) => a.salaryNegotiable !== b.salaryNegotiable}>
                {({ getFieldValue }) =>
                  !getFieldValue("salaryNegotiable") && (
                    <>
                      <Col span={12} md={9}>
                        <ProFormDigit label="Lương từ" name="salaryMin" min={0} fieldProps={money} rules={[{ required: true, message: "Nhập lương tối thiểu" }]} />
                      </Col>
                      <Col span={12} md={9}>
                        <ProFormDigit
                          label="Lương đến"
                          name="salaryMax"
                          min={0}
                          fieldProps={money}
                          dependencies={["salaryMin"]}
                          rules={[
                            ({ getFieldValue: g }: Pick<FormInstance, "getFieldValue">) => ({
                              validator: (_: unknown, v?: number) =>
                                !v || !g("salaryMin") || v >= g("salaryMin") ? Promise.resolve() : Promise.reject(new Error("Phải lớn hơn hoặc bằng lương từ")),
                            }),
                          ]}
                        />
                      </Col>
                    </>
                  )
                }
              </Form.Item>
            </>
          ) : (
            <Col span={12} md={6}>
              <ProFormDigit label="Mức lương" name="salaryMin" min={0} fieldProps={money} rules={[{ required: true, message: "Vui lòng nhập mức lương" }]} />
            </Col>
          )}
          <Col span={12} md={6}>
            <ProFormDatePicker label="Ngày bắt đầu" name="startDate" fieldProps={{ format: "DD/MM/YYYY" }} rules={[{ required: true, message: "Chọn ngày bắt đầu" }]} />
          </Col>
          <Col span={12} md={6}>
            <ProFormDatePicker
              label="Hạn nộp hồ sơ"
              name="endDate"
              fieldProps={{ format: "DD/MM/YYYY" }}
              dependencies={["startDate"]}
              rules={[
                { required: true, message: "Chọn hạn nộp" },
                ({ getFieldValue }: Pick<FormInstance, "getFieldValue">) => ({
                  validator: (_: unknown, v?: dayjs.ConfigType) =>
                    !v || !getFieldValue("startDate") || !dayjs(v).isBefore(dayjs(getFieldValue("startDate")))
                      ? Promise.resolve()
                      : Promise.reject(new Error("Hạn nộp phải sau ngày bắt đầu")),
                }),
              ]}
            />
          </Col>
          <Col span={24} md={6}>
            <ProFormSwitch label="Hiển thị tin" name="isActive" checkedChildren="Đang tuyển" unCheckedChildren="Tạm dừng" initialValue={true} />
          </Col>
          <Col span={24}>
            {/*
              Ô soạn thảo là field của form (name=...), KHÔNG phải state của cả trang: gõ phím chỉ vẽ lại đúng ô này.
              Trước đây mỗi phím làm cả form vẽ lại, kéo theo các ô chọn đã mở (popup của rc-trigger / rc-portal
              có effect chạy mỗi lần render) => cập nhật dây chuyền, React báo "Maximum update depth exceeded".
            */}
            <ProForm.Item label="Mô tả công việc" name="description" initialValue="" required>
              <ReactQuill theme="snow" />
            </ProForm.Item>
          </Col>
          {v2 && (
            <>
              <Col span={24} md={12}>
                <ProForm.Item label="Yêu cầu ứng viên" name="requirements" initialValue="">
                  <ReactQuill theme="snow" />
                </ProForm.Item>
              </Col>
              <Col span={24} md={12}>
                <ProForm.Item label="Quyền lợi" name="benefits" initialValue="">
                  <ReactQuill theme="snow" />
                </ProForm.Item>
              </Col>
            </>
          )}
        </Row>
        <Divider />
      </ProForm>
    </div>
  );
};

export default ViewUpsertJob;
