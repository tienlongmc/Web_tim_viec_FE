import { Link } from "react-router-dom";
import { BRAND } from "@/config/brand";

const Footer = () => (
  <footer className="site-footer">
    <div className="site-container">
      <div className="site-footer__grid">
        <div>
          <h4>{BRAND.name}</h4>
          <p>{BRAND.tagline}</p>
          <p>
            Liên hệ:{" "}
            <a href={`mailto:${BRAND.contactEmail}`} style={{ display: "inline" }}>
              {BRAND.contactEmail}
            </a>
          </p>
        </div>
        <div>
          <h4>Ứng viên</h4>
          <Link to="/viec-lam">Tìm việc làm</Link>
          <Link to="/cong-ty">Danh sách công ty</Link>
          <Link to="/viec-da-luu">Việc đã lưu</Link>
          <Link to="/ho-so">Hồ sơ của tôi</Link>
        </div>
        <div>
          <h4>Nhà tuyển dụng</h4>
          <Link to="/admin/job/upsert">Đăng tin tuyển dụng</Link>
          <Link to="/admin/resume">Quản lý ứng viên</Link>
          <Link to="/lien-he">Liên hệ hợp tác</Link>
        </div>
        <div>
          <h4>Về chúng tôi</h4>
          <Link to="/gioi-thieu">Giới thiệu</Link>
          <Link to="/dieu-khoan">Điều khoản sử dụng</Link>
          <Link to="/chinh-sach-bao-mat">Chính sách bảo mật</Link>
        </div>
      </div>
      <div className="site-footer__copy">
        © {new Date().getFullYear()} {BRAND.name}. Bảo lưu mọi quyền.
      </div>
    </div>
  </footer>
);

export default Footer;
