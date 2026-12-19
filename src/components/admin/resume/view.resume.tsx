import { useEffect, useState } from "react";
import { App, Button, Descriptions, Drawer, Select, Space, Timeline } from "antd";
import dayjs from "dayjs";
import { callUpdateResumeStatus, callUpdateUserConnected } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import { backendFileUrl, ENV } from "@/config/env";
import { useAppSelector } from "@/redux/hooks";
import type { IResume } from "@/types/backend";

interface IProps {
  onClose: (v: boolean) => void;
  open: boolean;
  dataInit: IResume | null;
  setDataInit: (v: IResume | null) => void;
  reloadTable: () => void;
}

export const RESUME_STATUS_OPTIONS = [
  { value: "PENDING", label: "Đã nộp" },
  { value: "REVIEWING", label: "Đang xem xét" },
  { value: "APPROVED", label: "Phù hợp" },
  { value: "REJECTED", label: "Chưa phù hợp" },
];

const nameOf = (v: IResume["jobId"] | IResume["companyId"] | undefined) => (v && typeof v === "object" ? v.name : "");
const fmt = (d?: string | Date) => (d ? dayjs(d).format("DD/MM/YYYY HH:mm") : "");

/** Chi tiết 1 hồ sơ ứng tuyển: xem CV, đổi trạng thái, mở chat với ứng viên */
const ViewDetailResume = ({ onClose, open, dataInit, setDataInit, reloadTable }: IProps) => {
  const { message } = App.useApp();
  const authUser = useAppSelector((s) => s.account.user);
  const [status, setStatus] = useState<string>("PENDING");
  const [saving, setSaving] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (dataInit) setStatus(dataInit.status);
  }, [dataInit]);

  const close = () => {
    onClose(false);
    setDataInit(null);
  };

  const saveStatus = async () => {
    if (!dataInit?._id) return;
    setSaving(true);
    const res = await callUpdateResumeStatus(dataInit._id, status);
    setSaving(false);
    if (res?.data) {
      message.success("Đã cập nhật trạng thái hồ sơ");
      close();
      reloadTable();
    } else message.error(getErrorMessage(res, "Cập nhật trạng thái thất bại"));
  };

  /** Ghi nhận kết nối 2 chiều (BE dùng $addToSet) rồi mở trang chat trong tab mới */
  const openChat = async () => {
    if (!dataInit?.userId) return;
    setOpening(true);
    const res = await callUpdateUserConnected(authUser._id, [dataInit.userId]);
    setOpening(false);
    if (Number(res?.statusCode) >= 400) {
      message.error(getErrorMessage(res, "Không mở được cuộc trò chuyện"));
      return;
    }
    window.open(`/chat/${dataInit.userId}`, "_blank", "noopener");
  };

  return (
    <Drawer
      title="Thông tin hồ sơ ứng tuyển"
      placement="right"
      onClose={close}
      open={open}
      width="min(560px, 100vw)"
      destroyOnClose
      extra={
        <Space>
          {ENV.STREAM_KEY && (
            <Button loading={opening} onClick={openChat}>
              Nhắn tin
            </Button>
          )}
          <Button loading={saving} type="primary" onClick={saveStatus} disabled={!dataInit || status === dataInit.status}>
            Lưu trạng thái
          </Button>
        </Space>
      }
    >
      <Descriptions bordered column={1} size="small">
        <Descriptions.Item label="Email ứng viên">{dataInit?.email}</Descriptions.Item>
        <Descriptions.Item label="Trạng thái">
          <Select style={{ width: "100%" }} value={status} onChange={setStatus} options={RESUME_STATUS_OPTIONS} aria-label="Trạng thái hồ sơ" />
        </Descriptions.Item>
        <Descriptions.Item label="Vị trí">{nameOf(dataInit?.jobId)}</Descriptions.Item>
        <Descriptions.Item label="Công ty">{nameOf(dataInit?.companyId)}</Descriptions.Item>
        <Descriptions.Item label="Ngày nộp">{fmt(dataInit?.createdAt)}</Descriptions.Item>
        <Descriptions.Item label="Cập nhật">{fmt(dataInit?.updatedAt)}</Descriptions.Item>
        <Descriptions.Item label="CV">
          {dataInit?.url ? (
            <a href={backendFileUrl("resume", dataInit.url)} target="_blank" rel="noopener noreferrer">
              Xem / tải CV
            </a>
          ) : (
            "Chưa có CV"
          )}
        </Descriptions.Item>
      </Descriptions>

      {!!dataInit?.history?.length && (
        <>
          <h4 style={{ margin: "20px 0 12px" }}>Lịch sử xử lý</h4>
          <Timeline
            items={dataInit.history.map((h) => ({
              children: (
                <>
                  <b>{RESUME_STATUS_OPTIONS.find((o) => o.value === h.status)?.label ?? h.status}</b>
                  <div style={{ color: "#6b7280", fontSize: 13 }}>
                    {fmt(h.updatedAt)} · {h.updatedBy?.email}
                  </div>
                </>
              ),
            }))}
          />
        </>
      )}
    </Drawer>
  );
};

export default ViewDetailResume;
