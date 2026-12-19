import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { callFetchAccount } from "@/config/api";
import { refreshAccessToken } from "@/config/axios-customize";
import { clearAccessToken, getAccessToken, purgeLegacyToken } from "@/config/token";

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
 * Khởi động phiên: nếu chưa có access token trong RAM thì gọi /auth/refresh
 * (cookie httpOnly), sau đó lấy /auth/account. Luôn kết thúc với isLoading=false.
 */
export const fetchAccount = createAsyncThunk("account/fetchAccount", async (_, { rejectWithValue }) => {
  purgeLegacyToken();
  if (!getAccessToken()) {
    const refreshed = await refreshAccessToken();
    if (!refreshed?.access_token) return rejectWithValue("NO_SESSION");
  }
  const res = await callFetchAccount();
  if (res?.data?.user) return res.data;
  return rejectWithValue(res?.message ?? "NO_SESSION");
});

interface IState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isRefreshToken: boolean;
  errorRefreshToken: string;
  user: IAccountUser;
  activeMenu: string;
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
};

const fillUser = (state: IState, u: Partial<IAccountUser> | undefined) => {
  const base = emptyUser();
  state.user = {
    ...base,
    ...u,
    role: u?.role ?? base.role,
    company: u?.company ?? base.company,
    permissions: u?.permissions ?? [],
  } as IAccountUser;
};

export const accountSlide = createSlice({
  name: "account",
  initialState,
  reducers: {
    setActiveMenu: (state, action: PayloadAction<string>) => {
      state.activeMenu = action.payload;
    },
    setUserLoginInfo: (state, action: PayloadAction<Partial<IAccountUser> | undefined>) => {
      state.isAuthenticated = true;
      state.isLoading = false;
      fillUser(state, action.payload);
    },
    setLogoutAction: (state, _action: PayloadAction<unknown>) => {
      clearAccessToken();
      state.isAuthenticated = false;
      state.isLoading = false;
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
      fillUser(state, action.payload?.user as Partial<IAccountUser>);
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
