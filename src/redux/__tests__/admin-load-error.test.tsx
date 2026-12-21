import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callFetchCompany: vi.fn(),
  callFetchJob: vi.fn(),
  callFetchUser: vi.fn(),
  callFetchResume: vi.fn(),
  callFetchPermission: vi.fn(),
  callFetchRole: vi.fn(),
  callFetchRoleById: vi.fn(),
}));

import * as api from "@/config/api";
import { makeStore } from "@/redux/store";
import { useAppSelector } from "@/redux/hooks";
import { fetchCompany } from "@/redux/slice/companySlide";
import { fetchJob } from "@/redux/slice/jobSlide";
import { fetchUser } from "@/redux/slice/userSlide";
import { fetchResume } from "@/redux/slice/resumeSlide";
import { fetchPermission } from "@/redux/slice/permissionSlide";
import { fetchRole, fetchRoleById } from "@/redux/slice/roleSlide";
import { useLoadErrorNotice } from "@/hooks/use-load-error-notice";
import { fail, page, renderPage } from "@/test/utils";

const LISTS = [
  { name: "company", call: api.callFetchCompany, thunk: fetchCompany, fallback: "Không tải được danh sách công ty" },
  { name: "job", call: api.callFetchJob, thunk: fetchJob, fallback: "Không tải được danh sách tin tuyển dụng" },
  { name: "user", call: api.callFetchUser, thunk: fetchUser, fallback: "Không tải được danh sách người dùng" },
  { name: "resume", call: api.callFetchResume, thunk: fetchResume, fallback: "Không tải được danh sách hồ sơ ứng tuyển" },
  { name: "permission", call: api.callFetchPermission, thunk: fetchPermission, fallback: "Không tải được danh sách quyền" },
  { name: "role", call: api.callFetchRole, thunk: fetchRole, fallback: "Không tải được danh sách vai trò" },
] as const;

type SliceName = (typeof LISTS)[number]["name"];
// Các thunk danh sách cùng dạng tham số ({ query }): ép về 1 kiểu cho TypeScript
const load = (store: ReturnType<typeof makeStore>, thunk: unknown) => store.dispatch((thunk as typeof fetchJob)({ query: "current=1" }));

beforeEach(() => vi.clearAllMocks());

describe("slice quản trị: lỗi khi tải danh sách", () => {
  it.each(LISTS)("$name: API báo lỗi => tắt vòng xoay và lưu câu báo lỗi của máy chủ", async ({ name, call, thunk }) => {
    vi.mocked(call).mockResolvedValue(fail(500, "Máy chủ đang bảo trì") as never);
    const store = makeStore();
    await load(store, thunk);
    const state = store.getState()[name as SliceName];
    expect(state.isFetching).toBe(false);
    expect(state.error?.message).toBe("Máy chủ đang bảo trì");
  });

  it.each(LISTS)("$name: lỗi không rõ lý do => câu báo lỗi mặc định", async ({ name, call, thunk, fallback }) => {
    vi.mocked(call).mockRejectedValue(new Error("boom"));
    const store = makeStore();
    await load(store, thunk);
    expect(store.getState()[name as SliceName].error?.message).toBe(fallback);
  });

  it.each(LISTS)("$name: tải thành công => không có lỗi, có dữ liệu", async ({ name, call, thunk }) => {
    vi.mocked(call).mockResolvedValueOnce(fail(500, "x") as never).mockResolvedValueOnce(page([{ _id: "a1" }]) as never);
    const store = makeStore();
    await load(store, thunk);
    await load(store, thunk);
    const state = store.getState()[name as SliceName];
    expect(state.error).toBeNull();
    expect(state.isFetching).toBe(false);
    expect(state.result).toHaveLength(1);
  });

  it("role: lỗi khi tải 1 vai trò cũng được báo", async () => {
    vi.mocked(api.callFetchRoleById).mockResolvedValue(fail(404, "Không tìm thấy vai trò") as never);
    const store = makeStore();
    await store.dispatch(fetchRoleById("r1"));
    expect(store.getState().role.isFetchSingle).toBe(false);
    expect(store.getState().role.error?.message).toBe("Không tìm thấy vai trò");
  });
});

describe("useLoadErrorNotice", () => {
  const JobErrors = () => {
    useLoadErrorNotice(useAppSelector((s) => s.job.error));
    return null;
  };

  it("hiện thông báo lỗi, và báo lại khi lần tải sau lỗi y hệt", async () => {
    vi.mocked(api.callFetchJob).mockResolvedValue(fail(0, "Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại.") as never);
    const { store } = renderPage(<JobErrors />);
    await act(() => store.dispatch(fetchJob({ query: "current=1" })));
    expect(await screen.findByText("Có lỗi xảy ra")).toBeInTheDocument();
    expect(screen.getByText("Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại.")).toBeInTheDocument();

    await act(() => store.dispatch(fetchJob({ query: "current=2" })));
    await waitFor(() => expect(screen.getAllByText("Có lỗi xảy ra")).toHaveLength(2));
  });

  it("tải thành công thì không hiện gì", async () => {
    vi.mocked(api.callFetchJob).mockResolvedValue(page([]) as never);
    const { store } = renderPage(<JobErrors />);
    await act(() => store.dispatch(fetchJob({ query: "current=1" })));
    expect(screen.queryByText("Có lỗi xảy ra")).not.toBeInTheDocument();
  });
});
