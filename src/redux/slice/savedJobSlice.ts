import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchSavedJobIds, toggleSavedJob as toggleSaved } from "@/config/saved-jobs";

/** Danh sách id việc đã lưu của tài khoản đang đăng nhập (để tô nút trái tim ở mọi thẻ việc) */
export const loadSavedJobIds = createAsyncThunk("savedJobs/loadIds", (userId: string) => fetchSavedJobIds(userId));

/** Lưu / bỏ lưu. Lỗi trả về dạng message để UI hiển thị. */
export const toggleSavedJob = createAsyncThunk(
  "savedJobs/toggle",
  async ({ userId, jobId, saved }: { userId: string; jobId: string; saved: boolean }, { rejectWithValue }) => {
    const res = await toggleSaved(userId, jobId, saved);
    if (!res.ok) return rejectWithValue(res.message);
    return { id: jobId, saved: res.saved };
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
