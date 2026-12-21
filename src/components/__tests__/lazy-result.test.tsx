import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LazyResult from "../share/lazy-result";

describe("LazyResult", () => {
  it("tải lười nhưng vẫn hiện đủ tiêu đề và nút", async () => {
    render(<LazyResult status="404" title="Không tìm thấy trang" extra={<button>Về trang chủ</button>} />);
    expect(await screen.findByText("Không tìm thấy trang", {}, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Về trang chủ" })).toBeInTheDocument();
  });
});
