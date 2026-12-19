import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { callFetchSavedJobIds, callFetchSavedJobs, callSaveJob, callUnsaveJob } from "@/config/api";
import { getErrorMessage } from "@/config/axios-customize";
import type { IJob } from "@/types/backend";

/**
 * Danh sách id việc đã lưu của tài khoản đang đăng nhập (để tô nút trái tim ở mọi thẻ việc).
 * GET /users/saved-jobs/ids; dự phòng lấy từ trang đầu của GET /users/saved-jobs.
 */
export const loadSavedJobIds = createAsyncThunk("savedJobs/loadIds", async () => {
  const res = await callFetchSavedJobIds();
  if (Array.isArray(res?.data)) return res.data.map(String);
  const list = await callFetchSavedJobs(1, 100);
  return (list?.data?.result ?? []).map((j: IJob) => String(j._id)).filter(Boolean);
});

/** Lưu / bỏ lưu. Lỗi trả về dạng message để UI hiển thị. */
export const toggleSavedJob = createAsyncThunk(
  "savedJobs/toggle",
  async ({ jobId, saved }: { jobId: string; saved: boolean }, { rejectWithValue }) => {
    const res = saved ? await callUnsaveJob(jobId) : await callSaveJob(jobId);
    const code = Number(res?.statusCode);
    // 409 = đã lưu từ trước (coi như thành công)
    if (!(code >= 200 && code < 300) && !(code === 409 && !saved)) {
      return rejectWithValue(getErrorMessage(res, "Không lưu được việc làm, vui lòng thử lại."));
    }
    return { id: jobId, saved: !saved };
  }
);

interface IState {
  ids: string[];
  loaded: boolean;
}

const initialState: IState = { ids: [], loaded: false };

const savedJobSlice = createSlice({
  name: "savedJobs",
  initialState,
  reducers: {
    resetSavedJobs: () => initialState,
  },
  extraReducers: (b) => {
    b.addCase(loadSavedJobIds.fulfilled, (s, a) => {
      s.ids = a.payload;
      s.loaded = true;
    });
    b.addCase(loadSavedJobIds.rejected, (s) => {
      s.loaded = true;
    });
    b.addCase(toggleSavedJob.fulfilled, (s, a) => {
      const { id, saved } = a.payload;
      s.ids = saved ? [id, ...s.ids.filter((x) => x !== id)] : s.ids.filter((x) => x !== id);
    });
  },
});

export const { resetSavedJobs } = savedJobSlice.actions;
export default savedJobSlice.reducer;
