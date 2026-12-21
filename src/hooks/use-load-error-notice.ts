import { useEffect } from "react";
import { App } from "antd";
import type { ILoadError } from "@/redux/slice/load-error";

/**
 * Màn quản trị: tải danh sách lỗi => hiện thông báo lỗi (cùng kiểu với các thao tác lưu / xoá
 * trong khu quản trị: tiêu đề "Có lỗi xảy ra" kèm câu giải thích). Mỗi lần tải lỗi báo đúng 1 lần.
 */
export const useLoadErrorNotice = (error: ILoadError | null | undefined) => {
  const { notification } = App.useApp();
  const id = error?.id;
  const message = error?.message;
  useEffect(() => {
    if (id && message) notification.error({ key: `load-error-${id}`, message: "Có lỗi xảy ra", description: message });
  }, [id, message, notification]);
};
