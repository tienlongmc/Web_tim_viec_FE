import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./axios-customize";

/**
 * Bộ nhớ đệm dữ liệu phía trình duyệt (TanStack Query):
 *  - quay lại trang trước hiện ngay dữ liệu cũ rồi mới làm mới ngầm
 *  - đổi bộ lọc / trang giữ kết quả cũ trong lúc tải (không nháy khung chờ)
 *  - lỗi mạng tự thử lại 1 lần; lỗi 4xx thì không
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        const status = error instanceof ApiError ? error.statusCode : 0;
        return (status === 0 || status >= 500) && failureCount < 1;
      },
    },
  },
});

/** Khóa dữ liệu gắn với tài khoản: xóa khi đăng xuất / hết phiên */
export const USER_SCOPED_KEYS = ["me"] as const;

export const clearUserQueries = () => {
  queryClient.removeQueries({ queryKey: [...USER_SCOPED_KEYS] });
};
