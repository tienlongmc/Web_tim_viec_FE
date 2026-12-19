/**
 * Danh mục dùng cho tìm việc / đăng tin. Giá trị (value) là mã lưu ở BE (job.location, job.level...).
 * Giữ mã cũ HANOI / HOCHIMINH / DANANG / OTHER để tương thích dữ liệu đang có.
 */
export interface IOption {
  label: string;
  value: string;
}

type Region = { label: string; value: string; children: IOption[] };

const p = (label: string, value: string): IOption => ({ label, value });

/** 63 tỉnh/thành, chia theo miền (lọc nhiều cấp: miền > tỉnh) */
export const LOCATION_TREE: Region[] = [
  {
    label: "Miền Bắc",
    value: "REGION_NORTH",
    children: [
      p("Hà Nội", "HANOI"), p("Hải Phòng", "HAIPHONG"), p("Quảng Ninh", "QUANGNINH"), p("Bắc Ninh", "BACNINH"),
      p("Hải Dương", "HAIDUONG"), p("Hưng Yên", "HUNGYEN"), p("Vĩnh Phúc", "VINHPHUC"), p("Thái Nguyên", "THAINGUYEN"),
      p("Bắc Giang", "BACGIANG"), p("Phú Thọ", "PHUTHO"), p("Nam Định", "NAMDINH"), p("Thái Bình", "THAIBINH"),
      p("Hà Nam", "HANAM"), p("Ninh Bình", "NINHBINH"), p("Hòa Bình", "HOABINH"), p("Lào Cai", "LAOCAI"),
      p("Yên Bái", "YENBAI"), p("Tuyên Quang", "TUYENQUANG"), p("Hà Giang", "HAGIANG"), p("Cao Bằng", "CAOBANG"),
      p("Bắc Kạn", "BACKAN"), p("Lạng Sơn", "LANGSON"), p("Điện Biên", "DIENBIEN"), p("Lai Châu", "LAICHAU"),
      p("Sơn La", "SONLA"),
    ],
  },
  {
    label: "Miền Trung - Tây Nguyên",
    value: "REGION_CENTRAL",
    children: [
      p("Đà Nẵng", "DANANG"), p("Thanh Hóa", "THANHHOA"), p("Nghệ An", "NGHEAN"), p("Hà Tĩnh", "HATINH"),
      p("Quảng Bình", "QUANGBINH"), p("Quảng Trị", "QUANGTRI"), p("Thừa Thiên Huế", "HUE"), p("Quảng Nam", "QUANGNAM"),
      p("Quảng Ngãi", "QUANGNGAI"), p("Bình Định", "BINHDINH"), p("Phú Yên", "PHUYEN"), p("Khánh Hòa", "KHANHHOA"),
      p("Ninh Thuận", "NINHTHUAN"), p("Bình Thuận", "BINHTHUAN"), p("Kon Tum", "KONTUM"), p("Gia Lai", "GIALAI"),
      p("Đắk Lắk", "DAKLAK"), p("Đắk Nông", "DAKNONG"), p("Lâm Đồng", "LAMDONG"),
    ],
  },
  {
    label: "Miền Nam",
    value: "REGION_SOUTH",
    children: [
      p("Hồ Chí Minh", "HOCHIMINH"), p("Bình Dương", "BINHDUONG"), p("Đồng Nai", "DONGNAI"), p("Bà Rịa - Vũng Tàu", "VUNGTAU"),
      p("Long An", "LONGAN"), p("Tây Ninh", "TAYNINH"), p("Bình Phước", "BINHPHUOC"), p("Cần Thơ", "CANTHO"),
      p("Tiền Giang", "TIENGIANG"), p("Bến Tre", "BENTRE"), p("Vĩnh Long", "VINHLONG"), p("Trà Vinh", "TRAVINH"),
      p("Đồng Tháp", "DONGTHAP"), p("An Giang", "ANGIANG"), p("Kiên Giang", "KIENGIANG"), p("Hậu Giang", "HAUGIANG"),
      p("Sóc Trăng", "SOCTRANG"), p("Bạc Liêu", "BACLIEU"), p("Cà Mau", "CAMAU"),
    ],
  },
  {
    label: "Khác",
    value: "REGION_OTHER",
    children: [p("Làm việc từ xa", "REMOTE"), p("Nước ngoài", "OVERSEAS"), p("Khác", "OTHER")],
  },
];

export const LOCATIONS: IOption[] = LOCATION_TREE.flatMap((r) => r.children);

/** Mở rộng mã miền thành danh sách mã tỉnh */
export const expandLocations = (values: string[]): string[] => {
  const out = new Set<string>();
  values.forEach((v) => {
    const region = LOCATION_TREE.find((r) => r.value === v);
    if (region) region.children.forEach((c) => out.add(c.value));
    else out.add(v);
  });
  return [...out];
};

export const getLocationLabel = (value?: string) => {
  if (!value) return "Chưa cập nhật";
  return LOCATIONS.find((l) => l.value === value)?.label ?? (value === "ALL" ? "Toàn quốc" : value);
};

/**
 * Ngành nghề. Giá trị lưu ở backend chính là tên tiếng Việt (job.category là chuỗi tự do),
 * nên tin cũ / dữ liệu nhập từ nơi khác vẫn hiển thị đúng dù danh sách này thay đổi.
 * KHÔNG dùng dấu phẩy trong tên (dấu phẩy là ký tự ngăn cách nhiều giá trị trên URL và trong query).
 */
export const CATEGORIES: IOption[] = [
  "IT phần mềm",
  "Kinh doanh",
  "Marketing",
  "Kế toán",
  "Nhân sự",
  "Thiết kế",
  "Chăm sóc khách hàng",
  "Tài chính / Ngân hàng",
  "Hành chính / Văn phòng",
  "Kỹ thuật / Cơ khí",
  "Sản xuất / Vận hành",
  "Xây dựng / Kiến trúc",
  "Giáo dục / Đào tạo",
  "Y tế / Dược",
  "Logistics / Xuất nhập khẩu",
  "Nhà hàng / Khách sạn / Du lịch",
  "Luật / Pháp lý",
  "Bất động sản",
  "Khác",
].map((name) => p(name, name));

export const SKILLS: IOption[] = [
  "React.JS", "Vue.JS", "Angular", "Node.JS", "Nest.JS", "TypeScript", "JavaScript", "Java", "Spring Boot", "Python",
  "PHP", ".NET", "Go", "Flutter", "React Native", "SQL", "DevOps", "AWS", "Tester", "Frontend", "Backend", "Fullstack",
  "Tiếng Anh", "Tiếng Nhật", "Excel", "Photoshop", "Figma", "SEO", "Bán hàng", "Kế toán tổng hợp", "Chăm sóc khách hàng",
].map((s) => p(s, s.toUpperCase()));

export const LEVELS: IOption[] = [
  p("Thực tập sinh", "INTERN"), p("Mới tốt nghiệp", "FRESHER"), p("Nhân viên", "JUNIOR"), p("Nhân viên cấp cao", "MIDDLE"),
  p("Chuyên gia / Senior", "SENIOR"), p("Trưởng nhóm", "LEADER"), p("Quản lý", "MANAGER"), p("Giám đốc", "DIRECTOR"),
];

export const WORK_TYPES: IOption[] = [
  p("Toàn thời gian", "FULL_TIME"), p("Bán thời gian", "PART_TIME"), p("Làm từ xa", "REMOTE"),
  p("Thực tập", "INTERN"), p("Tự do / Freelance", "FREELANCE"),
];

/** Kinh nghiệm: value = số năm tối thiểu (lọc experience>=n hoặc khoảng) */
export const EXPERIENCES: { label: string; value: string; min?: number; max?: number }[] = [
  { label: "Không yêu cầu", value: "0", min: 0, max: 0 },
  { label: "Dưới 1 năm", value: "0-1", min: 0, max: 1 },
  { label: "1 - 3 năm", value: "1-3", min: 1, max: 3 },
  { label: "3 - 5 năm", value: "3-5", min: 3, max: 5 },
  { label: "Trên 5 năm", value: "5+", min: 5 },
];

/** Khoảng lương (triệu VND / tháng) */
export const SALARY_RANGES: { label: string; value: string; min?: number; max?: number }[] = [
  { label: "Dưới 10 triệu", value: "0-10", max: 10_000_000 },
  { label: "10 - 15 triệu", value: "10-15", min: 10_000_000, max: 15_000_000 },
  { label: "15 - 20 triệu", value: "15-20", min: 15_000_000, max: 20_000_000 },
  { label: "20 - 30 triệu", value: "20-30", min: 20_000_000, max: 30_000_000 },
  { label: "30 - 50 triệu", value: "30-50", min: 30_000_000, max: 50_000_000 },
  { label: "Trên 50 triệu", value: "50+", min: 50_000_000 },
  { label: "Thỏa thuận", value: "negotiable" },
];

export const SORTS: IOption[] = [
  p("Mới cập nhật", "-updatedAt"), p("Mới đăng", "-createdAt"), p("Lương cao nhất", "-salary"),
];

export const labelOf = (list: IOption[], value?: string) =>
  (value && list.find((o) => o.value === value)?.label) || value || "";
