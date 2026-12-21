import { describe, expect, it } from "vitest";
import { pastCvLabel, validateCvFile } from "../client/modal/apply.modal";

describe("pastCvLabel (CV lấy từ lần ứng tuyển trước)", () => {
  it("nói rõ việc đã ứng tuyển và ngày gửi", () => {
    expect(pastCvLabel({ jobId: { _id: "1", name: "Lập trình viên React" }, createdAt: "2026-12-01T08:00:00Z" })).toBe(
      'CV đã gửi khi ứng tuyển "Lập trình viên React" (01/12/2026)'
    );
  });

  it("không biết tên việc thì ghi ngày gửi", () => {
    expect(pastCvLabel({ jobId: "abc", createdAt: "2026-11-05T08:00:00Z" })).toBe("CV đã gửi ngày 05/11/2026");
  });

  it("không có thông tin gì thêm vẫn dễ hiểu, không có số thứ tự khó hiểu", () => {
    const label = pastCvLabel({ jobId: "abc" });
    expect(label).toBe("CV đã gửi ở lần ứng tuyển trước");
    expect(label).not.toMatch(/\d/);
  });
});

describe("validateCvFile", () => {
  it("chặn sai định dạng, quá lớn, rỗng", () => {
    expect(validateCvFile({ name: "a.exe", size: 10 })).toMatch(/pdf/);
    expect(validateCvFile({ name: "a.pdf", size: 6 * 1024 * 1024 })).toMatch(/5MB/);
    expect(validateCvFile({ name: "a.pdf", size: 0 })).toMatch(/rỗng/);
    expect(validateCvFile({ name: "a.pdf", size: 100 })).toBeNull();
  });
});
