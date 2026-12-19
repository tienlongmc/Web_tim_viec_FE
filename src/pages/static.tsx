import { Link } from "react-router-dom";
import { Button, Result } from "antd";
import { BRAND } from "@/config/brand";
import Seo from "@/components/share/seo";

type Kind = "about" | "contact" | "terms" | "privacy" | "404";

const CONTENT: Record<Exclude<Kind, "404">, { title: string; path: string; body: JSX.Element }> = {
  about: {
    title: "Giới thiệu",
    path: "/gioi-thieu",
    body: (
      <>
        <p>
          {BRAND.name} là nền tảng tuyển dụng kết nối ứng viên với nhà tuyển dụng trên toàn quốc: tìm việc theo ngành nghề, địa điểm,
          mức lương; ứng tuyển trực tuyến và theo dõi trạng thái hồ sơ.
        </p>
        <p>Nhà tuyển dụng có thể đăng tin, quản lý ứng viên và trao đổi trực tiếp với ứng viên.</p>
      </>
    ),
  },
  contact: {
    title: "Liên hệ",
    path: "/lien-he",
    body: (
      <p>
        Mọi góp ý, hợp tác tuyển dụng xin gửi về email <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>. Chúng tôi phản
        hồi trong 1-2 ngày làm việc.
      </p>
    ),
  },
  terms: {
    title: "Điều khoản sử dụng",
    path: "/dieu-khoan",
    body: (
      <ul>
        <li>Người dùng cung cấp thông tin trung thực khi đăng ký, đăng tin và ứng tuyển.</li>
        <li>Nghiêm cấm đăng tin tuyển dụng sai sự thật, lừa đảo, thu phí ứng viên.</li>
        <li>{BRAND.name} có quyền gỡ tin và khóa tài khoản vi phạm.</li>
      </ul>
    ),
  },
  privacy: {
    title: "Chính sách bảo mật",
    path: "/chinh-sach-bao-mat",
    body: (
      <ul>
        <li>CV và thông tin liên hệ chỉ được chia sẻ cho nhà tuyển dụng mà bạn ứng tuyển.</li>
        <li>Mật khẩu được mã hóa; phiên đăng nhập dùng cookie bảo mật (httpOnly).</li>
        <li>Bạn có thể yêu cầu xóa tài khoản và dữ liệu bằng cách liên hệ {BRAND.contactEmail}.</li>
      </ul>
    ),
  },
};

const StaticPage = ({ kind }: { kind: Kind }) => {
  if (kind === "404")
    return (
      <>
        <Seo title="Không tìm thấy trang" noindex />
        <Result
          status="404"
          title="Không tìm thấy trang"
          subTitle="Trang bạn tìm không tồn tại hoặc đã được chuyển đi."
          extra={
            <Link to="/">
              <Button type="primary">Về trang chủ</Button>
            </Link>
          }
        />
      </>
    );
  const c = CONTENT[kind];
  return (
    <div className="site-container">
      <Seo title={c.title} path={c.path} />
      <article className="card rich-text">
        <h1>{c.title}</h1>
        {c.body}
      </article>
    </div>
  );
};

export default StaticPage;
