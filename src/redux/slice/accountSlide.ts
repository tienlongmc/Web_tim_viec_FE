import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { callFetchAccount } from "@/config/api";
import { restoreSession } from "@/config/session";
import { clearAccessToken } from "@/config/token";

export interface IAccountUser {
  _id: string;
  email: string;
  name: string;
  role: { _id: string; name: string };
  age: number;
  address: string;
  company: { _id: string; name: string };
  permissions: {
    _id: string;
    name: string;
    apiPath: string;
    method: string;
    module: string;
  }[];
  avatar: string;
  connected: string[] | undefined;
}

/**
 * Khôi phục phiên khi mở app. Luôn kết thúc với isLoading=false (không còn kẹt loading ở /admin).
 *
 * Cách tìm lại phiên cho backend cũ / mới: xem config/session.ts.
 */
export const fetchAccount = createAsyncThunk("account/fetchAccount", async (_, { rejectWithValue }) => {
  if (!(await restoreSession())) return rejectWithValue("NO_SESSION");
  const res = await callFetchAccount(true);
  if (res?.data?.user) return res.data;
  // token hỏng / bị thu hồi: xóa hẳn, coi như khách
  if (Number(res?.statusCode) === 401 || Number(res?.statusCode) === 403) clearAccessToken();
  return rejectWithValue(res?.message ?? "NO_SESSION");
});

interface IState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isRefreshToken: boolean;
  errorRefreshToken: string;
  user: IAccountUser;
  activeMenu: string;
  /** true = người dùng vừa tự bấm "Đăng xuất" (khác với hết phiên): trang đang mở không tự chuyển sang trang đăng nhập */
  manualLogout: boolean;
}

const emptyUser = (): IAccountUser => ({
  _id: "",
  email: "",
  name: "",
  role: { _id: "", name: "" },
  age: 0,
  address: "",
  company: { _id: "", name: "" },
  permissions: [],
  avatar: "",
  connected: [],
});

const initialState: IState = {
  isAuthenticated: false,
  isLoading: true,
  isRefreshToken: false,
  errorRefreshToken: "",
  user: emptyUser(),
  activeMenu: "home",
  manualLogout: false,
};

type RawUser = Partial<IAccountUser> & { permission?: IAccountUser["permissions"] };

const fillUser = (state: IState, u: RawUser | undefined) => {
  const base = emptyUser();
  const { permission, ...rest } = u ?? {};
  state.user = {
    ...base,
    ...rest,
    _id: rest._id ? String(rest._id) : "",
    role: rest.role ?? base.role,
    company: rest.company ?? base.company,
    // backend cũ trả "permission" (số ít) ở /auth/login
    permissions: rest.permissions ?? permission ?? [],
    avatar: rest.avatar ?? "",
  } as IAccountUser;
};

export const accountSlide = createSlice({
  name: "account",
  initialState,
  reducers: {
    setActiveMenu: (state, action: PayloadAction<string>) => {
      state.activeMenu = action.payload;
    },
    setUserLoginInfo: (state, action: PayloadAction<RawUser | undefined>) => {
      state.isAuthenticated = true;
      state.isLoading = false;
      state.manualLogout = false;
      fillUser(state, action.payload);
    },
    /** manual: true khi người dùng tự bấm "Đăng xuất" (nơi gọi tự chuyển về trang chủ); bỏ trống khi hết phiên */
    setLogoutAction: (state, action: PayloadAction<{ manual?: boolean } | undefined>) => {
      clearAccessToken();
      state.isAuthenticated = false;
      state.isLoading = false;
      state.manualLogout = !!action.payload?.manual;
      state.user = emptyUser();
    },
    setRefreshTokenAction: (state, action: PayloadAction<{ status?: boolean; message?: string } | undefined>) => {
      state.isRefreshToken = action.payload?.status ?? false;
      state.errorRefreshToken = action.payload?.message ?? "";
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchAccount.pending, (state) => {
      state.isLoading = true;
    });
    builder.addCase(fetchAccount.fulfilled, (state, action) => {
      state.isAuthenticated = true;
      state.isLoading = false;
      state.manualLogout = false;
      fillUser(state, action.payload?.user as RawUser);
    });
    builder.addCase(fetchAccount.rejected, (state) => {
      state.isAuthenticated = false;
      state.isLoading = false;
      state.user = emptyUser();
    });
  },
});

export const { setActiveMenu, setUserLoginInfo, setLogoutAction, setRefreshTokenAction } = accountSlide.actions;

export default accountSlide.reducer;
