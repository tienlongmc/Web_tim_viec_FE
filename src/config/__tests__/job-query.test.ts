import { describe, expect, it } from "vitest";
import { buildJobQuery, containsParam, containsValue, countActiveFilters, filterToSearch, parseFilter } from "../job-query";
import { stringifyQuery } from "../qs";
import { expandLocations, LOCATIONS } from "../job-options";
import { convertSlug } from "../utils";
import { formatSalary, idFromSlug, jobPath } from "../format";

const params = (q: string) => new URLSearchParams(q);
/** Dấu gạch chéo ngược (viết bằng mã để không nhầm khi escape) */
const BS = String.fromCharCode(92);

describe("bộ lọc tìm việc <-> URL", () => {
  it("đọc bộ lọc từ URL", () => {
    const f = parseFilter(params("q=k%E1%BA%BF+to%C3%A1n&loc=HANOI,DANANG&cat=K%E1%BA%BF+to%C3%A1n&level=SENIOR&salary=15-20&exp=1-3&sort=-salary&page=3"));
    expect(f).toMatchObject({ q: "kế toán", loc: ["HANOI", "DANANG"], cat: ["Kế toán"], level: ["SENIOR"], salary: "15-20", exp: "1-3", sort: "-salary", page: 3 });
  });

  it("ghi bộ lọc ra URL gọn (bỏ giá trị rỗng, mặc định) và đọc lại được y nguyên", () => {
    expect(filterToSearch({ page: 1, sort: "-updatedAt", loc: [], q: undefined })).toBe("");
    const f = { q: "react", loc: ["HOCHIMINH"], skills: ["REACT.JS", "NODE.JS"], type: ["REMOTE"], salary: "20-30", page: 2 };
    expect(parseFilter(params(filterToSearch(f)))).toMatchObject(f);
  });

  it("trang không hợp lệ quay về 1", () => {
    expect(parseFilter(params("page=abc")).page).toBe(1);
    expect(parseFilter(params("page=-4")).page).toBe(1);
  });
});

describe("buildJobQuery - backend mới", () => {
  it("gửi đủ tham số lọc theo hợp đồng API", () => {
    const q = buildJobQuery({ q: "kế toán", loc: ["HANOI"], cat: ["Kế toán"], skills: ["EXCEL"], level: ["JUNIOR"], type: ["FULL_TIME"], salary: "10-15", exp: "1-3", sort: "-salary", page: 2 }, true);
    expect(q).toContain("current=2");
    expect(q).toContain("pageSize=12");
    expect(q).toContain(`q=${encodeURIComponent("kế toán")}`);
    expect(q).toContain("location=HANOI");
    expect(q).toContain(`category=${encodeURIComponent("Kế toán")}`);
    expect(q).toContain("skills=EXCEL");
    expect(q).toContain("level=JUNIOR");
    expect(q).toContain("workType=FULL_TIME");
    expect(q).toContain("salary>=10000000");
    expect(q).toContain("salary<=15000000");
    expect(q).toContain("experience>=1");
    expect(q).toContain("experience<=3");
    expect(q).toContain("sort=-salary");
    expect(q).not.toContain("isActive");
  });

  it("chọn cả miền thì mở rộng thành danh sách tỉnh", () => {
    const q = buildJobQuery({ loc: ["REGION_NORTH"] }, true);
    expect(q).toContain("HANOI");
    expect(q).toContain("HAIPHONG");
    expect(q).not.toContain("REGION_NORTH");
    expect(expandLocations(["REGION_SOUTH", "HANOI"])).toContain("HOCHIMINH");
  });

  it("lương thỏa thuận và lọc theo công ty", () => {
    expect(buildJobQuery({ salary: "negotiable" }, true)).toContain("salaryNegotiable=true");
    expect(buildJobQuery({ companyId: "64b000000000000000000001", pageSize: 6 }, true)).toContain("company._id=64b000000000000000000001");
  });
});

describe("buildJobQuery - backend cũ (giảm cấp êm)", () => {
  it("tìm theo tên bằng regex đã escape, không gửi tham số backend cũ không hiểu", () => {
    const q = buildJobQuery({ q: "C++ (senior)", cat: ["IT phần mềm"], type: ["REMOTE"], exp: "1-3", salary: "negotiable", level: ["SENIOR"] }, false);
    expect(q).toContain(`name=/${encodeURIComponent(["C", "+", "+ ", "(senior", ")"].join(BS))}/i`);
    expect(q).not.toMatch(/(^|&)q=/);
    expect(q).not.toContain("category=");
    expect(q).not.toContain("workType=");
    expect(q).not.toContain("experience");
    expect(q).not.toContain("salaryNegotiable");
    expect(q).toContain("level=SENIOR");
  });

  it("tự thêm điều kiện chỉ lấy tin đang mở, còn hạn", () => {
    const q = buildJobQuery({}, false);
    expect(q).toContain("isActive=true");
    expect(q).toMatch(/endDate>=\d{4}-\d{2}-\d{2}/);
  });
});

describe("containsParam", () => {
  it("backend mới: không escape, nhưng bỏ ký tự làm regex không hợp lệ", () => {
    expect(containsParam("name", "FPT Software", true)).toBe(`name=/${encodeURIComponent("FPT Software")}/i`);
    expect(decodeURIComponent(containsParam("name", "C++", true))).toBe("name=/C/i");
    expect(decodeURIComponent(containsParam("name", "(abc", true))).toBe("name=/abc/i");
  });
  it("backend cũ: escape ký tự đặc biệt", () => {
    expect(decodeURIComponent(containsParam("name", "a.b*c", false))).toBe(`name=/a${BS}.b${BS}*c/i`);
  });
  it("containsValue (bảng quản trị): cùng quy tắc, chưa mã hóa URL, nhận cả số", () => {
    expect(containsValue("C++", false)).toBe(`/C${BS}+${BS}+/i`);
    expect(containsValue("C++", true)).toBe("/C/i");
    expect(containsValue("  Kế toán & Thuế ", true)).toBe("/Kế toán & Thuế/i");
    expect(containsValue(15000000 as unknown as string, true)).toBe("/15000000/i");
    // ghép vào query: stringifyQuery mới là nơi mã hóa
    expect(stringifyQuery({ current: 1, name: containsValue("A&B", true), level: ["JUNIOR", "SENIOR"], empty: "", none: undefined })).toBe(
      "current=1&name=%2FA%26B%2Fi&level=JUNIOR%2CSENIOR",
    );
  });
});

describe("tiện ích hiển thị", () => {
  it("đếm bộ lọc đang bật theo khả năng backend", () => {
    const f = { loc: ["HANOI"], cat: ["IT phần mềm"], exp: "1-3", salary: "negotiable", type: ["REMOTE"] };
    expect(countActiveFilters(f, true)).toBe(5);
    expect(countActiveFilters(f, false)).toBe(1);
  });

  it("slug tiếng Việt và URL việc làm", () => {
    expect(convertSlug("Kế toán tổng hợp - Đà Nẵng (Lương cao!)")).toBe("ke-toan-tong-hop-da-nang-luong-cao");
    const path = jobPath({ _id: "64b000000000000000000001", name: "Lập trình viên React" });
    expect(path).toBe("/viec-lam/lap-trinh-vien-react-64b000000000000000000001");
    expect(idFromSlug(path.split("/").pop())).toBe("64b000000000000000000001");
    expect(idFromSlug("khong-co-id")).toBeNull();
  });

  it("định dạng lương", () => {
    expect(formatSalary({ salary: 0 })).toBe("Thỏa thuận");
    expect(formatSalary({ salary: 12000000 })).toMatch(/12\.000\.000/);
    expect(formatSalary({ salary: 0, salaryMin: 10_000_000, salaryMax: 15_500_000 })).toBe("10 - 15,5 triệu");
    expect(formatSalary({ salary: 0, salaryMax: 20_000_000 })).toBe("Tới 20 triệu");
    expect(formatSalary({ salary: 30_000_000, salaryNegotiable: true })).toBe("Thỏa thuận");
  });

  it("đủ 63 tỉnh thành và không trùng mã", () => {
    const provinces = LOCATIONS.filter((l) => !["REMOTE", "OVERSEAS", "OTHER"].includes(l.value));
    expect(provinces).toHaveLength(63);
    expect(new Set(LOCATIONS.map((l) => l.value)).size).toBe(LOCATIONS.length);
  });
});
