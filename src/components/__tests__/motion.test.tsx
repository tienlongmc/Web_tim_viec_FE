import { useRef } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Link, RouterProvider, useParams, useSearchParams } from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import AnimatedRoutes from "@/motion/animated-routes";
import { Fx, getEngine, loadMotion } from "@/motion";
import { sanitizeHtml } from "../share/safe-html";

const Detail = () => {
  const { id } = useParams();
  const [sp] = useSearchParams();
  return (
    <div>
      <h1>Chi tiết {id}</h1>
      <span data-testid="tab">{sp.get("tab") ?? "none"}</span>
      <Link to="/">Về trang chủ</Link>
      <Link to={`/viec/${id}?tab=2`}>Đổi tab</Link>
    </div>
  );
};

const pages: RouteObject[] = [
  {
    index: true,
    element: (
      <div>
        <h1>Trang chủ</h1>
        <Link to="/viec/42">Xem việc 42</Link>
      </div>
    ),
  },
  { path: "viec/:id", element: <Detail /> },
  { path: "*", element: <h1>Không tìm thấy</h1> },
];

const renderShell = (route = "/") => {
  const onSwap = vi.fn();
  const router = createMemoryRouter([{ path: "/*", element: <AnimatedRoutes routes={pages} onSwap={onSwap} /> }], { initialEntries: [route] });
  render(<RouterProvider router={router} />);
  return { router, onSwap };
};

describe("Chuyển trang (AnimatedRoutes)", () => {
  it("bấm link: đổi sang trang mới, cuộn lên đầu và báo cho khung trang", async () => {
    const { onSwap } = renderShell();
    expect(screen.getByRole("heading", { name: "Trang chủ" })).toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("link", { name: "Xem việc 42" }));

    expect(await screen.findByRole("heading", { name: "Chi tiết 42" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Trang chủ" })).not.toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(onSwap).toHaveBeenCalledTimes(1);
  });

  it("chỉ đổi query trên cùng trang: cập nhật ngay, không chạy hiệu ứng chuyển trang", async () => {
    const { onSwap } = renderShell("/viec/7");
    expect(screen.getByTestId("tab")).toHaveTextContent("none");

    await userEvent.setup().click(screen.getByRole("link", { name: "Đổi tab" }));

    expect(screen.getByTestId("tab")).toHaveTextContent("2");
    expect(onSwap).not.toHaveBeenCalled();
  });

  it("nút Back của trình duyệt đưa về trang trước", async () => {
    const { router } = renderShell();
    await userEvent.setup().click(screen.getByRole("link", { name: "Xem việc 42" }));
    await screen.findByRole("heading", { name: "Chi tiết 42" });

    await act(async () => {
      await router.navigate(-1);
    });

    expect(await screen.findByRole("heading", { name: "Trang chủ" })).toBeInTheDocument();
  });

  it("đường dẫn lạ hiện trang không tìm thấy", () => {
    renderShell("/khong-co");
    expect(screen.getByRole("heading", { name: "Không tìm thấy" })).toBeInTheDocument();
  });
});

const Box = ({ effect }: { effect: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref}>
      <p className="item">Nội dung</p>
      <Fx scope={ref}>
        {(m) => {
          effect();
          m.staggerIn(".item");
        }}
      </Fx>
    </div>
  );
};

describe("Fx (hiệu ứng GSAP nạp trễ)", () => {
  it("engine chưa nạp: nội dung vẫn hiện bình thường, không chạy hiệu ứng", () => {
    const effect = vi.fn();
    render(<Box effect={effect} />);
    expect(getEngine()).toBeNull();
    expect(screen.getByText("Nội dung")).toBeVisible();
    expect(effect).not.toHaveBeenCalled();
  });

  it('người dùng bật "giảm chuyển động": engine đã nạp nhưng không tạo animation nào', async () => {
    await act(async () => {
      await loadMotion();
    });
    expect(getEngine()).not.toBeNull();
    const effect = vi.fn();
    render(<Box effect={effect} />);
    await waitFor(() => expect(screen.getByText("Nội dung")).toBeVisible());
    expect(effect).not.toHaveBeenCalled();
    expect(screen.getByText("Nội dung").getAttribute("style") ?? "").toBe("");
  });
});

describe("sanitizeHtml", () => {
  it("giữ định dạng cơ bản, bỏ script / iframe / thuộc tính sự kiện / style", () => {
    const clean = sanitizeHtml(
      '<h2>Mô tả</h2><ul><li><strong>Đậm</strong></li></ul><script>alert(1)</script><iframe src="https://evil.example"></iframe><img src="a.png" onerror="alert(1)"><p style="position:fixed">x</p><a href="javascript:alert(1)">l</a><form><input name="p"></form>'
    );
    expect(clean).toContain("<h2>Mô tả</h2>");
    expect(clean).toContain("<strong>Đậm</strong>");
    expect(clean).not.toMatch(/<script|<iframe|onerror|javascript:|style=|<form|<input/i);
  });

  it("giá trị rỗng trả chuỗi rỗng", () => {
    expect(sanitizeHtml(undefined)).toBe("");
    expect(sanitizeHtml(null)).toBe("");
  });
});
