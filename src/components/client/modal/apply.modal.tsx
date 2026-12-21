import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Modal, Radio, Skeleton, Space, Upload } from "antd";
import type { UploadProps } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { useAppSelector } from "@/redux/hooks";
import { callCreateResume, callUploadSingleFile } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { formatDate } from "@/config/format";
import { myResumeHistoryQuery, profileQuery } from "@/config/queries";
import { queryClient } from "@/config/query-client";
import { Fx } from "@/motion";
import type { ICvItem, IJob, IResume } from "@/types/backend";

interface IProps {
  isModalOpen: boolean;
  setIsModalOpen: (v: boolean) => void;
  jobDetail: IJob | null;
}

export const CV_MAX_SIZE = 5 * 1024 * 1024;
export const CV_EXT = /\.(pdf|doc|docx)$/i;

/** Kiểm tra file CV phía FE (BE kiểm tra lại cả nội dung file) */
export const validateCvFile = (file: { name: string; size: number }): string | null => {
  if (!CV_EXT.test(file.name)) return "Chỉ nhận file .pdf, .doc, .docx";
  if (file.size > CV_MAX_SIZE) return "File CV phải nhỏ hơn 5MB";
  if (file.size === 0) return "File CV rỗng";
  return null;
};

const UPLOAD = "__upload__";

/** Tên dễ hiểu cho CV lấy từ một lần ứng tuyển trước: nói rõ đã gửi cho việc nào, ngày nào */
export const pastCvLabel = (r: Pick<IResume, "jobId" | "createdAt">): string => {
  const job = r.jobId && typeof r.jobId === "object" ? r.jobId.name?.trim() : "";
  const date = formatDate(r.createdAt);
  if (job) return `CV đã gửi khi ứng tuyển "${job}"${date ? ` (${date})` : ""}`;
  return date ? `CV đã gửi ngày ${date}` : "CV đã gửi ở lần ứng tuyển trước";
};

/** Ứng tuyển: chọn CV đã có (trong hồ sơ / lần nộp trước) hoặc tải CV mới */
const ApplyModal = ({ isModalOpen, setIsModalOpen, jobDetail }: IProps) => {
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);
  const user = useAppSelector((s) => s.account.user);
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const [choice, setChoice] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  const enabled = isModalOpen && isAuthenticated;
  const profile = useQuery({ ...profileQuery(user._id), enabled });
  const history = useQuery({ ...myResumeHistoryQuery(), enabled });
  const loadingCvs = enabled && (profile.isPending || history.isPending);

  /** CV trong hồ sơ + CV đã dùng ở các lần nộp trước (bỏ trùng) */
  const cvs = useMemo(() => {
    const list: ICvItem[] = [...(profile.data?.cvs ?? [])];
    (history.data ?? []).forEach((r) => {
      if (r.url && !list.some((c) => c.url === r.url)) list.push({ name: pastCvLabel(r), url: r.url });
    });
    return list.slice(0, 10);
  }, [profile.data, history.data]);

  useEffect(() => {
    if (isModalOpen) {
      setError(null);
      setUploaded("");
      setChoice(null);
    }
  }, [isModalOpen]);

  // mặc định chọn CV đầu tiên nếu có, không thì chọn "tải CV mới"
  const selected = choice ?? cvs[0]?.url ?? UPLOAD;

  const fail = (msg: string) => {
    setError(msg);
    setErrorCount((n) => n + 1);
  };

  const uploadProps: UploadProps = {
    maxCount: 1,
    accept: ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    beforeUpload(file) {
      const err = validateCvFile(file);
      if (err) {
        message.error(err);
        return Upload.LIST_IGNORE;
      }
      return true;
    },
    async customRequest({ file, onSuccess, onError }) {
      const res = await callUploadSingleFile(file as Blob, "resume");
      if (res?.data?.fileName) {
        setUploaded(res.data.fileName);
        setError(null);
        onSuccess?.("ok");
      } else {
        setUploaded("");
        onError?.(new Error(getErrorMessage(res, "Tải CV thất bại")));
      }
    },
    onChange(info) {
      if (info.file.status === "done") message.success("Đã tải CV lên");
      if (info.file.status === "error") message.error(info.file.error?.message ?? "Tải CV thất bại");
      if (info.file.status === "removed") setUploaded("");
    },
  };

  const submit = async () => {
    if (!jobDetail?._id || !jobDetail.company?._id) return;
    const url = selected === UPLOAD ? uploaded : selected;
    if (!url) {
      fail("Vui lòng chọn hoặc tải lên CV");
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await callCreateResume(url, jobDetail.company._id, jobDetail._id);
    setSubmitting(false);
    const code = Number(res?.statusCode);
    if (code >= 200 && code < 300) {
      message.success("Ứng tuyển thành công! Nhà tuyển dụng sẽ liên hệ nếu hồ sơ phù hợp.");
      queryClient.setQueryData(["me", "applied", jobDetail._id], true);
      void queryClient.invalidateQueries({ queryKey: ["me", "resumes"] });
      void queryClient.invalidateQueries({ queryKey: ["me", "resume-history"] });
      setIsModalOpen(false);
      return;
    }
    if (code === 409) {
      queryClient.setQueryData(["me", "applied", jobDetail._id], true);
      fail("Bạn đã ứng tuyển việc làm này rồi.");
    } else fail(getErrorMessage(res, "Ứng tuyển thất bại, vui lòng thử lại."));
  };

  const goLogin = () => {
    setIsModalOpen(false);
    navigate(`/login?callback=${encodeURIComponent(location.pathname + location.search)}`);
  };

  return (
    <Modal
      title={`Ứng tuyển: ${jobDetail?.name ?? ""}`}
      open={isModalOpen}
      onCancel={() => setIsModalOpen(false)}
      maskClosable={false}
      destroyOnClose
      width="min(560px, calc(100vw - 24px))"
      footer={
        isAuthenticated ? (
          <Space>
            <Button onClick={() => setIsModalOpen(false)}>Hủy</Button>
            <Button type="primary" loading={submitting} disabled={loadingCvs} onClick={submit}>
              Nộp hồ sơ
            </Button>
          </Space>
        ) : (
          <Button type="primary" onClick={goLogin}>
            Đăng nhập để ứng tuyển
          </Button>
        )
      }
    >
      {isAuthenticated ? (
        <div ref={bodyRef}>
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            <div>
              Ứng tuyển vị trí <b>{jobDetail?.name}</b> tại <b>{jobDetail?.company?.name}</b> bằng tài khoản <b>{user.email}</b>.
            </div>
            {loadingCvs ? (
              <Skeleton active paragraph={{ rows: 2 }} title={false} />
            ) : (
              <Radio.Group value={selected} onChange={(e) => setChoice(e.target.value)} className="radio-stack" aria-label="Chọn CV">
                {cvs.map((cv) => (
                  <Radio key={cv.url} value={cv.url}>
                    {cv.name}
                  </Radio>
                ))}
                <Radio value={UPLOAD}>Tải CV mới từ máy</Radio>
              </Radio.Group>
            )}
            {!loadingCvs && selected === UPLOAD && (
              <Upload {...uploadProps}>
                <Button icon={<UploadOutlined />}>Chọn file CV (.pdf, .doc, .docx, tối đa 5MB)</Button>
              </Upload>
            )}
            {error && <Alert className="apply-error" type="error" showIcon message={error} role="alert" />}
          </Space>
          {/* Lắc nhẹ khung báo lỗi mỗi lần nộp không thành công */}
          {errorCount > 0 && (
            <Fx scope={bodyRef} deps={[errorCount]}>
              {(m) => {
                m.shake(".apply-error");
              }}
            </Fx>
          )}
        </div>
      ) : (
        <p>Bạn cần đăng nhập để nộp hồ sơ ứng tuyển.</p>
      )}
    </Modal>
  );
};

export default ApplyModal;
