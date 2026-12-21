import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { accountState, renderPage } from "@/test/utils";

// Đếm số lần ô chọn công ty vẽ lại
const selectRenders = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/components/admin/user/debouce.select", () => ({
  DebounceSelect: () => {
    selectRenders.count += 1;
    return <div data-testid="company-select" />;
  },
}));
vi.mock("react-quill", () => ({
  default: ({ value, onChange }: { value?: string; onChange?: (v: string) => void }) => (
    <textarea data-testid="quill" value={value ?? ""} onChange={(e) => onChange?.(e.target.value)} />
  ),
}));
vi.mock("@/config/backend", async (orig) => ({
  ...(await orig<typeof import("@/config/backend")>()),
  ensureCaps: vi.fn(async () => ({ v2: true })),
  useBackendCaps: () => ({ v2: true }),
}));
vi.mock("@/config/api", async (orig) => ({
  ...(await orig<typeof import("@/config/api")>()),
  callCreateJob: vi.fn(),
  callFetchCompany: vi.fn(),
  callFetchCompanyById: vi.fn(),
  callFetchJobById: vi.fn(),
  callUpdateJob: vi.fn(),
}));

import ViewUpsertJob from "@/components/admin/job/upsert.job";

describe("Form tin tuyển dụng: gõ mô tả", () => {
  it("gõ vào ô mô tả không làm cả form (và các ô chọn) vẽ lại", async () => {
    renderPage(<ViewUpsertJob />, { account: accountState("admin"), route: "/admin/job/upsert", path: "/admin/job/upsert" });
    const [description] = await screen.findAllByTestId("quill");
    await waitFor(() => expect(screen.getByTestId("company-select")).toBeInTheDocument());
    const before = selectRenders.count;

    const user = userEvent.setup();
    await user.type(description, "Mô tả công việc khá dài");

    expect(description).toHaveValue("Mô tả công việc khá dài");
    // trước khi sửa: mỗi phím vẽ lại cả form => ô chọn vẽ lại ~23 lần, kéo theo vòng cập nhật của popup
    expect(selectRenders.count - before).toBe(0);
  });

});
