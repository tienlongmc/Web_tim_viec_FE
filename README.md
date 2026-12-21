# Web tìm việc – Frontend

Giao diện web tìm việc làm: ứng viên tìm và ứng tuyển, nhà tuyển dụng đăng tin và xem hồ sơ, quản trị viên quản lý hệ thống.

Backend là dự án riêng: [tienlongmc/Web_tim_viec_BE](https://github.com/tienlongmc/Web_tim_viec_BE).

## Tính năng chính

- Tìm việc theo từ khoá và bộ lọc, xem chi tiết việc làm.
- Xem danh sách và trang chi tiết công ty.
- Đăng ký, đăng nhập (kể cả bằng Google), xác thực tài khoản, quên mật khẩu.
- Ứng tuyển kèm CV, lưu việc, xem các việc đã ứng tuyển, sửa hồ sơ cá nhân.
- Nhắn tin và gọi video (khi có đặt `VITE_STREAM_KEY`).
- Khu quản trị: công ty, người dùng, tin tuyển dụng, hồ sơ ứng tuyển, vai trò và quyền.

## Công nghệ

React 18, TypeScript, Vite, Ant Design, Redux Toolkit. Test bằng Vitest.

## Chạy ở máy

Cần Node.js 20.19 trở lên (nếu dùng Node 22 thì từ 22.12).

```bash
npm ci                    # cài thư viện
cp .env.example .env      # Windows: copy .env.example .env
# mở .env, sửa VITE_BACKEND_URL thành địa chỉ backend
npm run dev               # mở http://localhost:3000
```

## Lệnh

| Lệnh | Việc làm |
| --- | --- |
| `npm run dev` | Chạy ở máy, sửa code là thấy ngay. |
| `npm run build` | Kiểm tra kiểu và build ra thư mục `dist/`. |
| `npm run preview` | Chạy thử bản đã build. |
| `npm run typecheck` | Kiểm tra kiểu TypeScript. |
| `npm run lint` | Kiểm tra quy tắc viết code. |
| `npm test` | Chạy test. |

## Biến môi trường

Đặt trong file `.env` (mẫu ở `.env.example`). Các biến `VITE_*` được ghi vào bản build, đổi thì phải build lại. Không đưa `.env` lên git.

| Biến | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `VITE_BACKEND_URL` | Có | Địa chỉ backend. Đặt `same-origin` nếu API nằm cùng tên miền với web. |
| `VITE_FRONTEND_URL` | Nên có khi build | Địa chỉ web thật, dùng cho SEO và sitemap. |
| `PORT` | Không | Cổng khi chạy `dev` / `preview`, mặc định 3000. |
| `DEV_PROXY_TARGET` | Không | Chỉ dùng ở máy khi `VITE_BACKEND_URL=same-origin`: địa chỉ backend để chuyển tiếp `/api` và `/images`. |
| `VITE_STREAM_KEY` | Không | Khoá công khai của Stream cho nhắn tin, gọi video. Bỏ trống thì tắt hai tính năng này. |
| `VITE_APP_NAME` | Không | Tên thương hiệu. Mặc định đặt ở `src/config/brand-defaults.ts`. |
| `VITE_APP_TAGLINE` | Không | Câu giới thiệu ngắn. |
| `VITE_APP_CONTACT_EMAIL` | Không | Email liên hệ ở chân trang. |
| `VITE_APP_LOGO` | Không | Đường dẫn logo. |
| `VITE_APP_PRIMARY_COLOR` | Không | Màu chủ đạo (`#rrggbb`). Mặc định đặt ở `src/config/brand-defaults.ts`. |

## Đưa lên chạy thật

`npm run build` tạo thư mục `dist/` toàn file tĩnh, đặt lên dịch vụ web tĩnh bất kỳ. Đã có sẵn cấu hình cho Vercel (`vercel.json`), Cloudflare Pages và Netlify (`public/_headers`, `public/_redirects`).
