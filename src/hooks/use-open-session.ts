import { useState } from "react";

/**
 * Số thứ tự của lần mở hiện tại (tăng 1 mỗi lần `open` chuyển từ false sang true).
 * Dùng làm `key` cho form nằm trong modal: mỗi lần mở là một form MỚI hoàn toàn,
 * không còn dính giá trị của lần mở trước (ví dụ sửa người A xong bấm "Thêm mới" lại thấy công ty của A).
 */
export const useOpenSession = (open: boolean) => {
  const [prevOpen, setPrevOpen] = useState(open);
  const [session, setSession] = useState(0);
  // cập nhật state ngay trong lúc render (mẫu "derived state" của React): không có khung hình trung gian
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setSession((s) => s + 1);
  }
  return session;
};
