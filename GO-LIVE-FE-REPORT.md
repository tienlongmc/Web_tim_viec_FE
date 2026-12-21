# Báo cáo đưa frontend lên chạy thật

Ngày 19/12/2026. Nhánh `go-live/optimize`, PR: https://github.com/tienlongmc/Web_tim_viec_FE/pull/1

## 1. Tóm tắt

- Frontend đã nâng cấp xong và chạy được với **cả hai bản backend**: bản đang ở `main` của repo backend (gọi là "backend cũ") và bản mới ở nhánh `go-live/optimize` (PR #1 bên backend, chưa gộp).
- Lần mở trang đầu nhẹ hơn 4 lần: từ 1.452 KB xuống 361 KB (đã nén).
- 105 test tự động đều đạt. Kiểm tra kiểu và kiểm tra quy tắc code không còn lỗi.
- Đã chạy thử trên trình duyệt với cả hai bản backend chạy ở máy, ở ba cỡ màn hình: điện thoại, máy tính bảng, máy tính.
- **Chưa** đưa lên máy chủ thật. Trên GitHub không có dấu hiệu nào cho thấy repo tự deploy khi `main` thay đổi (mục 8).
- Những thứ chưa kiểm tra được vì cần khóa thật: đăng nhập Google, gửi email, nhắn tin và gọi video (mục 7).
- Việc anh cần làm để go live nằm ở mục 10.

## 2. Đã làm gì

### Chạy được ngay

- `npm run dev` không còn sập vì thiếu `PORT` (mặc định cổng 3000).
- Thiếu địa chỉ backend thì trang báo rõ "Thiếu cấu hình" và lệnh build dừng lại, thay vì tạo ra bản gọi nhầm địa chỉ.
- Có `.env.example` và README hướng dẫn chạy. File `.env.production` (trỏ về `localhost:8000`) đã gỡ khỏi git.

### Đăng nhập và phân quyền

- Hết lỗi `/admin` quay mãi không vào: khách vào `/admin` được đưa tới trang đăng nhập rồi quay lại đúng trang.
- Route chia theo vai trò: ứng viên, nhà tuyển dụng, quản trị. Sai vai trò thì báo "Không có quyền truy cập".
- Với backend mới, phiên đăng nhập giữ bằng cookie mà JavaScript không đọc được; token không còn nằm trong trình duyệt hay trên thanh địa chỉ. Hết hạn thì tự làm mới một lần, không lặp vô hạn.
- Máy chủ khởi động lại hoặc mất mạng đúng lúc mở trang: lần mở sau vẫn còn phiên. Trước đó người dùng bị coi là đã đăng xuất hẳn.
- Bấm "Đăng xuất" ở trang nào cũng về trang chủ.
- Đường dẫn quay lại sau đăng nhập chỉ nhận đường dẫn trong trang (chặn chuyển hướng sang trang lạ).
- Thêm trang quên mật khẩu, gửi lại mã kích hoạt (cần backend mới).

### Bảo mật

- Mô tả việc làm và giới thiệu công ty được lọc bằng DOMPurify trước khi hiển thị (chặn chèn mã độc).
- Bỏ mọi dòng in token ra console.
- Bản build có chính sách CSP: chỉ chạy script của chính trang, chỉ gọi API tới backend đã cấu hình.
- Cấu hình hosting thêm các header chống nhúng trang vào khung, chống đoán kiểu file.

### Tốc độ

- Chia mã theo trang: chỉ tải phần đang dùng. Trang nhắn tin, gọi video, soạn tin tuyển dụng chỉ tải khi mở.
- Rê chuột vào link thì tải trước trang đó; dữ liệu danh sách được nhớ tạm nên quay lại không phải chờ.
- Gỡ 11 thư viện không dùng hoặc thay được bằng vài dòng code.

### Tìm việc và ứng tuyển

- Tìm theo từ khóa, có gợi ý khi gõ. Lọc theo địa điểm (63 tỉnh thành), ngành nghề, kỹ năng, cấp bậc, hình thức, mức lương, kinh nghiệm. Sắp xếp, phân trang.
- Bộ lọc nằm trên thanh địa chỉ: gửi link cho người khác là thấy đúng kết quả, bấm Back không mất bộ lọc.
- Chi tiết việc: thông tin chính, mô tả, yêu cầu, quyền lợi, việc tương tự, thông tin công ty.
- Ứng tuyển bằng CV có sẵn trong hồ sơ hoặc tải CV mới. Báo rõ khi đã ứng tuyển rồi hoặc tin hết hạn.
- Lưu việc, trang Việc đã lưu, trang Việc đã ứng tuyển (kèm trạng thái hồ sơ).
- Hồ sơ ứng viên: thông tin, kỹ năng, kinh nghiệm, học vấn, kho CV, nhận việc qua email, đổi mật khẩu.
- Trang danh sách công ty và trang từng công ty kèm các việc đang tuyển.

### Nhà tuyển dụng và quản trị

- Khung quản trị dùng được trên điện thoại (menu dạng ngăn kéo), chữ tiếng Việt thống nhất.
- Đăng và sửa tin với đủ trường mới (ngành nghề, hình thức, kinh nghiệm, khoảng lương, yêu cầu, quyền lợi).
- Xem hồ sơ ứng tuyển, đổi trạng thái, xem lịch sử xử lý.
- Sửa các lỗi có sẵn ở form quản trị, tìm ra khi chạy thử từng form:
  - Sửa một mục rồi bấm "Thêm mới" thì form vẫn còn dữ liệu của mục vừa sửa (có thể tạo nhầm người dùng kèm công ty của người khác).
  - Xem chi tiết người dùng làm sập trang.
  - Sửa công ty bắt tải lại logo.
  - Ô chọn vai trò và công ty luôn trống khi sửa.
  - Thêm người dùng gọi sai đường dẫn với backend cũ.

### Giao diện theo thiết bị

- Điện thoại (dưới 768px): thanh điều hướng ở đáy màn hình, bộ lọc dạng tấm trượt lên, nút Ứng tuyển luôn nằm ở đáy, bảng chuyển thành thẻ.
- Máy tính bảng (768 đến 991px): danh sách 2 cột, bộ lọc trong ngăn kéo.
- Máy tính (từ 992px): bộ lọc cố định bên trái.
- Chia theo CSS chứ không đoán loại thiết bị, nên xoay màn hình hay thu nhỏ cửa sổ đều đúng. Ô nhập trên thiết bị cảm ứng đủ lớn để iPhone không tự phóng to.
- Mọi trang có trạng thái đang tải, rỗng, lỗi (kèm nút Thử lại). Form báo lỗi ngay tại ô nhập.
- Tên, câu giới thiệu, logo, email liên hệ lấy từ cấu hình.

### Hiệu ứng chuyển cảnh (GSAP)

- Chuyển trang: trang cũ mờ đi khoảng 0,18 giây, trang mới hiện lên khoảng 0,32 giây. Bấm Back thì về đúng vị trí đang cuộn.
- Danh sách hiện dần từng mục, khối nội dung hiện khi cuộn tới, nút lưu việc nảy nhẹ, form rung nhẹ khi sai.
- Chỉ đổi vị trí và độ mờ nên không giật. Tự tắt khi người dùng bật "giảm chuyển động" trên máy.
- Thư viện GSAP chỉ tải sau khi trang đã hiện, không nằm trong phần tải đầu.

### SEO

- Mỗi trang có tiêu đề, mô tả, ảnh chia sẻ, link chuẩn riêng. Trang chi tiết việc có dữ liệu JobPosting để Google hiển thị dạng việc làm.
- Địa chỉ dễ đọc: `/viec-lam/lap-trinh-vien-react-<mã>`, `/cong-ty/<tên>-<mã>`. Link kiểu cũ tự chuyển sang link mới.
- Có `robots.txt` và script tạo `sitemap.xml` từ dữ liệu backend (chạy cùng lệnh build).

### Chất lượng code

- Kiểm tra kiểu TypeScript: 0 lỗi, đã bỏ các chỗ ép kiểu để lách. Thêm ESLint, không còn cảnh báo.
- Thêm 105 test cho các luồng chính (mục 6).
- Nâng các thư viện có bản vá bảo mật mà không phải sửa code: axios, react-router-dom, dompurify, lodash, vite.

## 3. Dung lượng trước và sau

Đo trên bản build, đơn vị KB.

| | Trước | Sau |
| --- | --- | --- |
| Phải tải ở lần mở đầu (đã nén gzip) | 1.385 JS + 67 CSS = 1.452 | **361** |
| Phải tải ở lần mở đầu (chưa nén) | 4.529 JS + 482 CSS = 5.011 | 1.112 |
| Toàn bộ mã (đã nén gzip) | 1.452, tải hết ngay | 1.521, chia 74 file, tải theo trang |

Mục tiêu đặt ra là dưới 1.000 KB (đã nén) cho lần mở đầu; kết quả là 361 KB.

Phần tải đầu gồm: mã chính 290 KB, React và bộ định tuyến 66 KB, CSS 4,5 KB.

Toàn bộ mã lớn hơn trước một chút vì có thêm tính năng và GSAP, nhưng người dùng chỉ tải phần của trang đang mở. Nặng nhất là trang nhắn tin (thư viện Stream), chỉ tải khi vào trang đó.

## 4. Bảng khớp frontend và backend

"Cũ" là backend đang ở `main`. "Mới" là nhánh `go-live/optimize` của backend.

| Tính năng | API | Cũ | Mới | Với backend cũ, frontend làm gì |
| --- | --- | --- | --- | --- |
| Đăng ký, kích hoạt bằng mã | `POST /auth/register`, `/auth/check-code` | Có | Có | |
| Gửi lại mã kích hoạt | `POST /auth/retry-active` | Không | Có | Ẩn nút |
| Đăng nhập, đăng xuất | `POST /auth/login`, `/auth/logout`, `GET /auth/account` | Có | Có | |
| Giữ phiên khi tải lại trang | `GET /auth/refresh` (cookie) | Hỏng | Có | Lưu token trong trình duyệt như bản cũ |
| Quên mật khẩu | `POST /auth/forgot-password`, `/auth/reset-password` | Không | Có | Ẩn link "Quên mật khẩu?" |
| Đăng nhập Google | `GET /auth/google/login` | Có, trả token trên địa chỉ và chuyển cứng về tên miền Vercel cũ | Có, về `/auth/callback` | Nhận token trên địa chỉ rồi xóa ngay khỏi thanh địa chỉ |
| Tìm việc | `GET /jobs` | Theo tên việc | Từ khóa `q` (tên, kỹ năng, công ty) | Tìm theo tên; tự lọc chỉ tin đang mở và còn hạn |
| Bộ lọc | `GET /jobs` | Địa điểm, kỹ năng, cấp bậc, lương | Thêm ngành nghề, hình thức, kinh nghiệm, lương thỏa thuận | Ẩn các bộ lọc chưa có |
| Gợi ý khi gõ | `GET /jobs/suggest` | Không | Có | Lấy gợi ý từ kết quả tìm thường |
| Việc tương tự | `GET /jobs/:id/similar` | Không | Có | Lấy việc cùng kỹ năng |
| Chi tiết việc | `GET /jobs/:id` | Có | Có | Ẩn các ô chưa có dữ liệu |
| Công ty | `GET /companies`, `/companies/:id` | Có | Có | |
| Tải CV, logo | `POST /files/upload` | Có | Có, kiểm tra loại file kỹ hơn | |
| Ứng tuyển | `POST /resumes` | Có | Có, báo trùng và báo hết hạn | |
| Việc đã ứng tuyển | `POST` (cũ) hoặc `GET /resumes/by-user` (mới) | Có | Có, phân trang | Tự chia trang ở frontend |
| Lưu việc | `/users/saved-jobs` | Không | Có | Lưu trên trình duyệt, có ghi chú; khi backend lên bản mới thì tự chuyển lên máy chủ |
| Hồ sơ ứng viên | `GET`, `PATCH /users/profile` | Không | Có | Chỉ sửa họ tên, tuổi, địa chỉ qua `PATCH /users/:id` |
| Kho CV trong hồ sơ | `PATCH /users/profile` | Không | Có | Ẩn; mỗi lần ứng tuyển tải CV lên |
| Nhận việc qua email | `/subscribers` | Không | Có | Ẩn mục này |
| Đổi mật khẩu | `PUT /users/change-password` | Có | Có | |
| Đăng, sửa tin tuyển dụng | `POST`, `PATCH /jobs` | Có, ít trường | Có, đủ trường | Form rút gọn đúng các trường backend nhận |
| Hồ sơ ứng tuyển, đổi trạng thái | `GET /resumes`, `PATCH /resumes/:id` | Có | Có | |
| Quản lý người dùng | `/users` | Tạo qua `/users/post_user`; sửa chỉ 4 trường | Đủ | Gọi đúng đường dẫn cũ; khóa các ô không sửa được |
| Vai trò, quyền hạn, công ty | `/roles`, `/permissions`, `/companies` | Có | Có | |
| Số liệu tổng quan | `GET /management` | Trả rỗng | Có | Hiện "Chưa có số liệu tổng quan" |
| Nhắn tin, gọi video | `/users/chat/token`, `/users/listChat/connect` + Stream | Có | Có | Cần khóa Stream ở cả hai phía |

Mọi dòng "Mới: Có" đã chạy được với backend mới ở máy. Không còn API nào frontend cần mà backend mới chưa có.

## 5. Phần cần backend mới mới chạy được

Khi backend còn là bản cũ, các phần sau bị ẩn hoặc giảm chức năng (frontend tự nhận biết, không cần sửa code khi backend lên bản mới):

- Quên mật khẩu, gửi lại mã kích hoạt.
- Tìm theo kỹ năng và tên công ty trong ô từ khóa; lọc theo ngành nghề, hình thức, kinh nghiệm, lương thỏa thuận.
- Lưu việc trên máy chủ (đổi máy vẫn thấy).
- Hồ sơ đầy đủ, kho CV, nhận việc qua email.
- Tin tuyển dụng với đủ trường mới.
- Số liệu ở trang tổng quan của quản trị.
- Phiên đăng nhập bằng cookie an toàn.
- Quản trị sửa giới tính, vai trò, công ty, mật khẩu của người dùng.

Ngoài ra **backend cũ chưa bật CORS**. Nếu chưa nâng backend thì web và API phải nằm cùng một địa chỉ (máy chủ chuyển tiếp `/api` và `/images` về backend), và build frontend với `VITE_BACKEND_URL=same-origin`.

## 6. Kết quả kiểm tra

**Tự động**

| Kiểm tra | Kết quả |
| --- | --- |
| Kiểu TypeScript (`tsc`) | 0 lỗi |
| Quy tắc code (`eslint`, không cho phép cảnh báo) | Sạch |
| Test (`vitest`) | 105 trên 105 đạt, 11 file |
| Build (`npm run build`) | Thành công |

Các test theo luồng:

- Đăng nhập (7): đúng và quay lại trang đang xem, sai mật khẩu, kiểm tra dữ liệu nhập, chặn chuyển hướng ra trang ngoài, đăng nhập Google, ẩn "Quên mật khẩu" với backend cũ.
- Tìm việc và lọc (7): từ khóa, bộ lọc, phân trang, đọc bộ lọc từ địa chỉ, không có kết quả, API lỗi, backend cũ.
- Chi tiết và ứng tuyển (10): hiện đủ thông tin, lọc mã độc trong mô tả, tin hết hạn, không tìm thấy tin, nộp bằng CV có sẵn, nộp trùng, chưa chọn CV, đã ứng tuyển từ trước, khách chưa đăng nhập, backend cũ.
- Lưu việc (6): lưu, bỏ lưu, API lỗi, khách, lưu trên trình duyệt với backend cũ, tự chuyển lên máy chủ khi backend được nâng.
- Bảo vệ route và khôi phục phiên (13), hiệu ứng (8), form quản trị (2).
- Phiên đăng nhập (21), tầng gọi API (13), bộ lọc và địa chỉ (15), chuyển hướng an toàn (3).

**Chạy thật với backend mới ở máy**

- Script gọi API đúng như frontend gọi: 101 trên 102 mục đạt. Mục còn lại là do backend cố ý không đổi mã làm mới trong 10 giây đầu, không phải lỗi. Script đi qua tìm việc, phiên đăng nhập, lưu việc, hồ sơ, tải CV, ứng tuyển, đăng ký, quên mật khẩu, đổi mật khẩu, nhà tuyển dụng đăng, sửa, xóa tin và đổi trạng thái hồ sơ.
- Trên trình duyệt, ba cỡ màn hình 390, 820, 1440: trang chủ, tìm việc, lọc, chi tiết, đăng nhập, tải lại vẫn giữ phiên, ứng tuyển bằng CV có sẵn, lưu và bỏ lưu, việc đã ứng tuyển, hồ sơ, đăng xuất.
- Đăng ký tài khoản mới: form báo lỗi đúng chỗ, mã kích hoạt sai bị từ chối, mã đúng thì kích hoạt được và đăng nhập được. Mã lấy thẳng từ cơ sở dữ liệu ở máy vì bản local không gửi email.
- Nhà tuyển dụng: tổng quan, danh sách tin, form đăng tin, danh sách hồ sơ ứng tuyển.
- Quản trị: thêm, sửa, xóa người dùng; sửa vai trò; sửa quyền hạn; sửa công ty.
- Không có lỗi CSP hay CORS trong console.

**Chạy thật với backend cũ ở máy** (frontend và API cùng địa chỉ)

- Nhận đúng là bản cũ. Tìm việc kể cả từ khóa có ký tự đặc biệt như "C++". Đăng nhập, tải lại vẫn giữ phiên. Lưu việc trên trình duyệt. Ứng tuyển. Hồ sơ rút gọn. Form đăng tin rút gọn.
- Quản trị: thêm, sửa, xóa người dùng; sửa vai trò; tìm kiếm công ty.

Dữ liệu thử tạo ra trong lúc kiểm tra đã được xóa.

## 7. Việc còn lại và hạn chế đã biết

**Chưa kiểm tra được** (cần khóa hoặc dịch vụ thật)

- Đăng nhập Google.
- Gửi email thật: mã kích hoạt, quên mật khẩu, việc làm qua email. Bản local không gửi email, nên mới thử được phần nhập mã, chưa thử phần nhận mã qua hộp thư.
- Nhắn tin và gọi video với Stream. Mới kiểm tra được là khi thiếu khóa thì trang báo rõ, không treo.
- `vercel.json` mới (thêm cache và header) chưa chạy trên Vercel thật.

**Thư viện còn cảnh báo bảo mật** (`npm audit`)

Còn 27 mục. 16 mục thuộc công cụ làm việc ở máy lập trình (vite, vitest, eslint), không nằm trong bản đưa lên web. 11 mục thuộc thư viện chạy trên web, gom về 4 gốc, đều phải nâng bản lớn nên chưa làm trong đợt này:

| Thư viện | Vấn đề | Đã giảm rủi ro thế nào | Cách sửa hẳn |
| --- | --- | --- | --- |
| `react-router` | Chuyển hướng lạ qua dấu gạch chéo ngược | Mọi đường dẫn quay lại đều qua hàm kiểm tra riêng | Lên React Router 7 |
| `quill` (trình soạn thảo) | Chèn mã qua nội dung soạn | Lọc bằng DOMPurify khi hiển thị | Đổi trình soạn thảo |
| `path-to-regexp` | Biểu thức chậm | Nằm trong phần của Pro Components mà app không dùng | Lên Pro Components 2.8 |
| `i18next` | Làm treo trang | Chỉ nằm trong trang nhắn tin, gọi video | Lên bản lớn của Stream |

**Khác**

- Phần quản trị cũ (bảng và form) được nới hai quy tắc ESLint, vì viết lại toàn bộ nằm ngoài phạm vi. Code mới thì áp dụng đủ.
- `sitemap.xml` chỉ tạo lúc build. Tin mới vào sitemap ở lần build sau.
- Trang là ứng dụng một trang: Google đọc được, nhưng Facebook và Zalo khi chia sẻ link chỉ thấy tiêu đề chung của trang (mục 9).
- Ảnh logo, icon, ảnh chia sẻ đang là ảnh mẫu.
- Trang nhắn tin nặng (thư viện Stream), lần đầu mở sẽ chờ lâu hơn các trang khác.

## 8. Repo có tự deploy khi `main` đổi không

Em đã kiểm tra repo trên GitHub: không có workflow, không có webhook, không có bản ghi deployment hay trạng thái kiểm tra nào trên `main`, không bật GitHub Pages, không có môi trường nào. Trong mã chỉ có `vercel.json`.

Kết luận: không thấy dấu hiệu nào cho thấy việc đẩy lên `main` sẽ tự deploy. Khi Vercel được nối với một repo GitHub, nó luôn để lại bản ghi deployment và trạng thái trên từng commit; repo này không có cái nào.

Em không xem được bảng điều khiển Vercel của anh, nên anh nên mở ra kiểm tra một lần. Nếu ở đó có nối với repo này thì sẽ xảy ra một trong hai trường hợp:

- Đã đặt sẵn `VITE_BACKEND_URL` trên Vercel: Vercel tự build và đưa bản mới lên.
- Chưa đặt: build **dừng và báo thiếu `VITE_BACKEND_URL`**, trang đang chạy vẫn giữ bản cũ cho tới khi anh đặt biến.

## 9. Đề xuất chuyển sang Next.js

Em chưa chuyển, chỉ đề xuất.

**Vì sao nên cân nhắc.** Hiện nội dung do JavaScript vẽ ra sau khi tải. Google vẫn đọc được nhưng chậm hơn. Facebook, Zalo, Messenger không chạy JavaScript, nên khi chia sẻ link một việc làm chỉ hiện tiêu đề chung thay vì tên việc, lương, công ty. Với trang tuyển dụng, phần lớn khách đến từ Google và link chia sẻ.

**Lợi ích.** Trang việc làm và trang công ty có sẵn nội dung ngay khi tải; chia sẻ link hiện đúng thông tin từng việc; sitemap luôn mới; máy yếu thấy nội dung sớm hơn.

**Công sức** (ước lượng của em, cho một người):

| Phần | Thời gian |
| --- | --- |
| Trang công khai: trang chủ, tìm việc, chi tiết việc, công ty, trang tĩnh | 2 đến 3 tuần |
| Khu đăng nhập và quản trị (giữ cách chạy hiện tại, chỉ chuyển khung) | 1 tuần |
| Test lại, chuyển hướng link cũ, triển khai | 1 tuần |

**Rủi ro.** Không còn là file tĩnh thuần, cần máy chủ Node hoặc Vercel, chi phí tăng. Ant Design và Pro Components cần cấu hình thêm để vẽ phía máy chủ. Cookie đăng nhập phải đi qua cả máy chủ web lẫn API. Hiệu ứng GSAP phải giữ ở phía trình duyệt.

**Cách nhẹ hơn, làm trước được** (2 đến 3 ngày): chỉ trả sẵn tiêu đề, mô tả, ảnh cho các bot chia sẻ link ở địa chỉ `/viec-lam/...`, bằng Cloudflare Worker hoặc một route nhỏ ở backend. Giải quyết được phần chia sẻ link mà không đổi framework.

**Khuyến nghị.** Go live với bản hiện tại. Làm cách nhẹ ở trên nếu anh cần link chia sẻ đẹp ngay. Sau một đến hai tháng, xem số liệu ở Google Search Console rồi quyết định có chuyển Next.js không.

## 10. Việc anh cần làm để go live

Theo thứ tự.

**1. Quyết định bản backend**

- Khuyến nghị: gộp và triển khai PR #1 bên repo backend để có đủ tính năng.
- Nếu giữ backend cũ: web và API phải cùng một địa chỉ (xem bước 4, cách B).

**2. Tên miền và HTTPS**

- Web: `tenmien.vn`. API: `api.tenmien.vn`. Hai địa chỉ phải chung tên miền gốc, nếu không Safari và iPhone sẽ chặn cookie đăng nhập.
- Cả hai phải chạy HTTPS. Backend mới ở chế độ thật chỉ gửi cookie đăng nhập qua HTTPS.

**3. Nơi đặt frontend**

Chọn một dịch vụ chứa web tĩnh có CDN: Vercel (đã có `vercel.json`) hoặc Cloudflare Pages (đã có `_headers`, `_redirects`). Cấu hình:

- Lệnh build: `npm run build`
- Thư mục kết quả: `dist`
- Node: 18 trở lên

**4. Biến môi trường của frontend** (đặt trên dịch vụ hosting, trước khi build)

| Biến | Giá trị |
| --- | --- |
| `VITE_BACKEND_URL` | Cách A (khuyến nghị, backend mới): `https://api.tenmien.vn`. Cách B (cùng địa chỉ): `same-origin` |
| `VITE_FRONTEND_URL` | `https://tenmien.vn` |
| `VITE_APP_NAME`, `VITE_APP_TAGLINE`, `VITE_APP_CONTACT_EMAIL` | Tên, câu giới thiệu, email của anh |
| `VITE_STREAM_KEY` | Khóa công khai của Stream nếu dùng nhắn tin, gọi video |

Thiếu `VITE_BACKEND_URL` thì build dừng. Đổi biến thì phải build lại.

Với cách B, máy chủ web phải chuyển tiếp `/api/*` và `/images/*` về backend.

**5. Biến môi trường của backend mới liên quan tới frontend**

| Biến | Giá trị |
| --- | --- |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | `https://tenmien.vn` |
| `CORS_ORIGINS` | `https://tenmien.vn` (thêm `https://www.tenmien.vn` nếu dùng) |
| `GOOGLE_CALLBACK_URL` | `https://api.tenmien.vn/api/v1/auth/google/callback` |
| `GOOGLE_SUCCESS_PATH` | `/auth/callback` |
| `STREAM_KEY`, `STREAM_SECRET` | Cùng ứng dụng Stream với `VITE_STREAM_KEY` |

Các biến còn lại xem báo cáo go-live của backend.

**6. Google và Stream**

- Trong Google Cloud Console, thêm địa chỉ ở `GOOGLE_CALLBACK_URL` vào danh sách được phép chuyển hướng.
- Tạo ứng dụng Stream nếu dùng nhắn tin, gọi video.

**7. Cloudflare** (nếu dùng)

- Chế độ SSL: Full (strict).
- Không bật "Cache Everything" cho cả trang. `index.html` không được nhớ lâu, nếu không người dùng không nhận được bản mới.
- Tắt Rocket Loader. Chính sách CSP của trang chỉ cho script của chính trang chạy.
- Muốn dùng Cloudflare Web Analytics hoặc Google Analytics thì phải thêm tên miền của chúng vào CSP trong `vite.config.ts`. Báo em làm.
- Đặt `api.tenmien.vn` sau Cloudflare thì bật `TRUST_PROXY` ở backend để giới hạn số lần gọi tính đúng theo người dùng.

**8. Thương hiệu**

Tên web và màu chủ đạo: sửa một chỗ ở `src/config/brand-defaults.ts` (logo ô vuông `logo.svg` tự sinh theo màu). Thay `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`, `public/og-image.png` (ảnh chia sẻ, 1200 x 630).

**9. Tài khoản mặc định**

Nếu cơ sở dữ liệu thật được tạo từ dữ liệu mẫu, tài khoản quản trị mặc định đang có mật khẩu yếu và tên đăng nhập nằm công khai trong mã nguồn. Đổi mật khẩu trước khi mở trang cho người ngoài.

**10. Kiểm tra sau khi lên**

- Thử sáu luồng trên điện thoại thật và máy tính: đăng ký, đăng nhập, tìm việc, ứng tuyển, đăng tin, đăng xuất.
- Tải lại trang sau khi đăng nhập: vẫn còn phiên. Thử thêm trên iPhone (Safari).
- Mở `https://tenmien.vn/sitemap.xml` và `/robots.txt`, rồi gửi sitemap lên Google Search Console.
- Build lại định kỳ (ví dụ mỗi ngày) để sitemap có tin mới.
