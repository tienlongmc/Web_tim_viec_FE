import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App, Button, Tooltip } from "antd";
import { HeartFilled, HeartOutlined } from "@ant-design/icons";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { toggleSavedJob } from "@/redux/slice/savedJobSlice";
import { queryClient } from "@/config/query-client";
import { Fx } from "@/motion";

interface IProps {
  jobId?: string;
  /** Nút to có chữ (trang chi tiết) thay vì nút tròn chỉ có biểu tượng (thẻ việc) */
  withText?: boolean;
  block?: boolean;
}

/** Nút lưu / bỏ lưu việc làm. Chưa đăng nhập => chuyển tới trang đăng nhập rồi quay lại. */
const SaveJobButton = ({ jobId, withText = false, block = false }: IProps) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const isAuthenticated = useAppSelector((s) => s.account.isAuthenticated);
  const userId = useAppSelector((s) => s.account.user._id);
  const saved = useAppSelector((s) => !!jobId && s.savedJobs.ids.includes(jobId));
  const [busy, setBusy] = useState(false);
  /** tăng mỗi lần vừa lưu xong => chạy hiệu ứng nảy (chỉ gắn GSAP sau lần bấm đầu, không tốn gì cho các thẻ khác) */
  const [popKey, setPopKey] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!jobId || busy) return;
    if (!isAuthenticated) {
      message.info("Vui lòng đăng nhập để lưu việc làm");
      navigate(`/login?callback=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    setBusy(true);
    const res = await dispatch(toggleSavedJob({ userId, jobId, saved }));
    setBusy(false);
    if (toggleSavedJob.fulfilled.match(res)) {
      message.success(res.payload.saved ? "Đã lưu việc làm" : "Đã bỏ lưu việc làm");
      if (res.payload.saved) setPopKey((k) => k + 1);
      void queryClient.invalidateQueries({ queryKey: ["me", "saved-jobs"] });
    } else {
      message.error((res.payload as string) || "Không lưu được việc làm");
    }
  };

  const label = saved ? "Bỏ lưu" : "Lưu tin";
  const icon = saved ? <HeartFilled style={{ color: "var(--brand)" }} /> : <HeartOutlined />;

  return (
    <span ref={ref} className={block ? "save-job save-job--block" : "save-job"}>
      {withText ? (
        <Button size="large" block={block} icon={icon} loading={busy} onClick={onClick} aria-pressed={saved}>
          {label}
        </Button>
      ) : (
        <Tooltip title={label}>
          <Button type="text" shape="circle" icon={icon} loading={busy} onClick={onClick} aria-label={label} aria-pressed={saved} />
        </Tooltip>
      )}
      {popKey > 0 && (
        <Fx scope={ref} deps={[popKey]}>
          {(m) => {
            m.pop(".anticon");
          }}
        </Fx>
      )}
    </span>
  );
};

export default SaveJobButton;
