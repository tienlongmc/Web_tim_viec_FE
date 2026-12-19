import { Action, combineReducers, configureStore, ThunkAction } from "@reduxjs/toolkit";
import accountReducer from "./slice/accountSlide";
import companyReducer from "./slice/companySlide";
import userReducer from "./slice/userSlide";
import jobReducer from "./slice/jobSlide";
import resumeReducer from "./slice/resumeSlide";
import permissionReducer from "./slice/permissionSlide";
import roleReducer from "./slice/roleSlide";
import savedJobsReducer from "./slice/savedJobSlice";

const rootReducer = combineReducers({
  account: accountReducer,
  company: companyReducer,
  user: userReducer,
  job: jobReducer,
  resume: resumeReducer,
  permission: permissionReducer,
  role: roleReducer,
  savedJobs: savedJobsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** Tạo store mới (dùng trong test với preloadedState) */
export const makeStore = (preloadedState?: Partial<RootState>) =>
  configureStore({ reducer: rootReducer, preloadedState: preloadedState as RootState | undefined });

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
export type AppThunk<ReturnType = void> = ThunkAction<ReturnType, RootState, unknown, Action<string>>;
