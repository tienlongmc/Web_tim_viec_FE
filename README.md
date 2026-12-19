# Web tìm việc – Frontend

Giao diện web tìm việc làm (ứng viên tìm và ứng tuyển, nhà tuyển dụng đăng tin và xem hồ sơ, quản trị viên quản lý hệ thống).

- React 18, Vite 4, TypeScript, Ant Design 5, Redux Toolkit, TanStack Query, GSAP (hiệu ứng chuyển trang).
- Backend là một dự án riêng (NestJS). Frontend chỉ là file tĩnh, gọi API qua địa chỉ đặt trong biến môi trường.
- Báo cáo đưa lên chạy thật và các việc cần làm: xem [GO-LIVE-FE-REPORT.md](./GO-LIVE-FE-REPORT.md).

## Chạy ở máy

Cần Node.js 18 trở lên.

```bash
npm ci                    # cài thư viện
cp .env.example .env      # Windows: copy .env.example .env
# mở .env, sửa VITE_BACKEND_URL thành địa chỉ backend
npm run dev               # mở http://localhost:3000
```

Thiếu `VITE_BACKEND_URL` thì trang hiện màn hình "Thiếu cấu hình" và lệnh build dừng lại, để không tạo ra bản gọi nhầm địa chỉ API.

### Chạy cùng backend ở máy

Ở thư mục backend chạy `npm run local` (API ở `http://localhost:8000`, có sẵn dữ liệu mẫu). Trong `.env` của frontend:

```
VITE_BACKEND_URL=http://localhost:8000
```

Bản local có sẵn ba tài khoản mẫu (quản trị, nhà tuyển dụng, ứng viên). Tên đăng nhập và mật khẩu được in ra khi backend khởi động lần đầu, cũng có trong README của backend.

## Biến môi trường

Các biến `VITE_*` được ghi cứng vào bản build. Đổi giá trị thì phải build lại.

| Biến | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `VITE_BACKEND_URL` | Có | Địa chỉ backend, ví dụ `https://api.tenmien.vn`. Đặt `same-origin` nếu API nằm cùng tên miền với web (xem bên dưới). |
| `VITE_FRONTEND_URL` | Nên có khi build | Địa chỉ web thật, ví dụ `https://tenmien.vn`. Dùng cho SEO: link chuẩn, ảnh chia sẻ, sitemap, robots.txt. |
| `PORT` | Không | Cổng khi chạy `dev` / `preview`. Mặc định 3000. |
| `DEV_PROXY_TARGET` | Không | Chỉ dùng ở máy khi `VITE_BACKEND_URL=same-origin`: nơi chuyển tiếp `/api` và `/images`, ví dụ `http://127.0.0.1:8000`. |
| `VITE_STREAM_KEY` | Không | Khóa công khai của Stream (nhắn tin, gọi video). Bỏ trống thì tắt hai tính năng này. |
| `VITE_APP_NAME` | Không | Tên thương hiệu. Mặc định `ViecLamNhanh`. |
| `VITE_APP_TAGLINE` | Không | Câu giới thiệu ngắn. |
| `VITE_APP_CONTACT_EMAIL` | Không | Email liên hệ hiện ở chân trang và trang Liên hệ. |
| `VITE_APP_LOGO` | Không | Đường dẫn logo. Mặc định `/logo.svg`. |

Không đưa file `.env` lên git. Trong frontend không có bí mật nào: mọi biến `VITE_*` đều lộ ra trình duyệt.

## Hai cách nối với backend

**1. Web và API khác địa chỉ** (ví dụ `tenmien.vn` và `api.tenmien.vn`)

- Frontend: `VITE_BACKEND_URL=https://api.tenmien.vn`.
- Backend phải cho phép địa chỉ web gọi sang (CORS) và gửi cookie đăng nhập. Hai địa chỉ nên chung tên miền gốc, nếu không Safari và iPhone sẽ chặn cookie.

**2. Web và API cùng địa chỉ** (máy chủ chuyển tiếp `/api` và `/images` về backend)

- Frontend: `VITE_BACKEND_URL=same-origin`.
- Không cần CORS, cookie đăng nhập luôn chạy. Đây là cách bắt buộc nếu backend chưa bật CORS (bản backend cũ).
- Chạy thử ở máy:

```
VITE_BACKEND_URL=same-origin
DEV_PROXY_TARGET=http://127.0.0.1:8000
```

Dùng `127.0.0.1` thay cho `localhost` ở `DEV_PROXY_TARGET` (Node trên Windows hay hiểu `localhost` thành IPv6 và không kết nối được).

## Chạy được với cả backend cũ lẫn mới

Lúc mở trang, frontend tự hỏi backend một lần để biết đang là bản nào (xem `src/config/backend.ts`):

- **Bản mới** (nhánh `go-live/optimize` của backend): đủ tính năng.
- **Bản cũ** (đang ở nhánh `main` của backend): vẫn tìm việc, xem chi tiết, đăng nhập, ứng tuyển, quản trị được. Những phần backend chưa có thì frontend tự ẩn hoặc dùng cách thay thế.

Bảng chi tiết từng tính năng nằm trong báo cáo go-live.

## Lệnh

| Lệnh | Việc làm |
| --- | --- |
| `npm run dev` | Chạy ở máy, sửa code là thấy ngay. |
| `npm run build` | Kiểm tra kiểu, build ra thư mục `dist/`, rồi tạo `sitemap.xml` và `robots.txt`. |
| `npm run preview` | Chạy thử bản đã build. |
| `npm run typecheck` | Kiểm tra kiểu TypeScript. |
| `npm run lint` | Kiểm tra quy tắc viết code (ESLint). |
| `npm test` | Chạy bộ test (Vitest + Testing Library). |
| `npm run analyze` | Build kèm `dist/stats.html` để xem thư viện nào nặng. |
| `npm run sitemap` | Tạo lại `dist/sitemap.xml` và `dist/robots.txt` từ dữ liệu backend. |

Máy ít RAM thì chạy test từng tiến trình một: `npx vitest run --single-thread`. Chạy riêng một file: `npx vitest run src/pages/__tests__/login.test.tsx`.

## Đưa lên chạy thật

`npm run build` tạo ra thư mục `dist/` gồm toàn file tĩnh. Đặt lên bất kỳ dịch vụ chứa web tĩnh nào (Vercel, Cloudflare Pages, Netlify, Nginx).

Máy chủ cần làm ba việc:

1. Đường dẫn nào không phải file thật thì trả về `index.html` (ứng dụng một trang).
2. File trong `/assets/` cho trình duyệt nhớ lâu (tên file đã có mã băm). `index.html` thì không nhớ.
3. Đặt biến môi trường **trước khi build** (ít nhất `VITE_BACKEND_URL` và `VITE_FRONTEND_URL`).

Đã có sẵn cấu hình cho:

- Vercel: `vercel.json`.
- Cloudflare Pages và Netlify: `public/_headers`, `public/_redirects`.

`sitemap.xml` chỉ được tạo lúc build (cần gọi được backend). Tin tuyển dụng mới sẽ vào sitemap ở lần build kế tiếp, hoặc khi chạy `npm run sitemap` rồi đưa lại hai file lên.

## Cấu trúc thư mục

```
src/
  config/       gọi API, phiên đăng nhập, nhận biết bản backend, bộ lọc tìm việc, định dạng
  motion/       hiệu ứng GSAP: chuyển trang, hiện dần, nạp trước trang sắp mở
  pages/        các trang: home, job, company, candidate, auth, admin
  components/   khối giao diện dùng chung (client, job, share, admin)
  redux/        trạng thái tài khoản, việc đã lưu, dữ liệu trang quản trị
  hooks/        hook nhỏ dùng chung
  styles/       kiểu giao diện (global.scss)
  test/         cài đặt và hàm hỗ trợ cho test
scripts/        tạo sitemap, phân tích dung lượng
public/         logo, icon, ảnh chia sẻ, robots.txt, _headers, _redirects
```

Đường dẫn trang chính: `/` trang chủ, `/viec-lam` tìm việc, `/viec-lam/<ten>-<ma>` chi tiết việc, `/cong-ty` danh sách công ty, `/viec-da-luu`, `/viec-da-ung-tuyen`, `/ho-so`, `/admin` khu quản trị.

## Thêm hiệu ứng

Thư viện GSAP chỉ được tải sau khi trang đã hiện xong, nên không làm chậm lần mở đầu. Thêm hiệu ứng cho một khối bằng component `Fx`:

```tsx
const ref = useRef<HTMLDivElement>(null);
<div ref={ref}>
  ...
  <Fx scope={ref}>{(m) => m.reveal(".card")}</Fx>
</div>
```

Quy tắc đang áp dụng: chỉ đổi vị trí và độ mờ (không đổi kích thước), mỗi hiệu ứng 0,2 đến 0,4 giây, tự tắt khi người dùng bật "giảm chuyển động" trên thiết bị. Các hiệu ứng có sẵn nằm ở `src/motion/engine.tsx`.

## Bảo mật

- Nội dung HTML do người dùng nhập (mô tả việc, giới thiệu công ty) được lọc bằng DOMPurify trước khi hiển thị.
- Bản build có chính sách CSP: chỉ chạy script của chính trang, chỉ gọi API tới backend đã cấu hình.
- Với backend mới, phiên đăng nhập giữ bằng cookie mà JavaScript không đọc được; token không lưu trong trình duyệt.
- Đường dẫn quay lại sau đăng nhập (`?callback=`) chỉ nhận đường dẫn trong trang.
