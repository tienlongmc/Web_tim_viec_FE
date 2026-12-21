/**
 * Lỗi khi tải dữ liệu cho màn quản trị. `id` là requestId của lần gọi bị lỗi:
 * lỗi giống hệt nhau ở hai lần tải khác nhau vẫn được báo lại.
 */
export interface ILoadError {
  id: string;
  message: string;
}

/**
 * Câu báo lỗi cho action rejected. Lớp gọi API không ném lỗi mà trả body lỗi ({ statusCode, message },
 * không có data) nên thunk tự từ chối kèm câu báo lỗi (payload); lỗi bất ngờ khác dùng câu mặc định.
 */
export const loadError = (action: { payload?: unknown; meta: { requestId: string } }, fallback: string): ILoadError => ({
  id: action.meta.requestId,
  message: typeof action.payload === "string" && action.payload ? action.payload : fallback,
});
