import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Alert } from "antd";
import { BRAND } from "@/config/brand";
import { Fx } from "@/motion";

interface IProps {
  title: string;
  subtitle?: ReactNode;
  /** Thông báo lỗi của form (đăng nhập sai, mã sai...) */
  error?: string | null;
  /** Rộng hơn cho form nhiều trường (đăng ký) */
  wide?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Khung dùng chung cho các trang đăng nhập / đăng ký / quên mật khẩu:
 * thẻ hiện ra nhẹ nhàng, lỗi thì lắc nhẹ khung báo lỗi để người dùng chú ý.
 */
const AuthCard = ({ title, subtitle, error, wide, children, footer }: IProps) => {
  const ref = useRef<HTMLDivElement>(null);
  // mỗi lần có lỗi mới (kể cả cùng nội dung) tăng 1 để chạy lại hiệu ứng lắc
  const [errorTick, setErrorTick] = useState(0);
  useEffect(() => {
    if (error) setErrorTick((n) => n + 1);
  }, [error]);

  return (
    <div className="auth-page">
      <div ref={ref} className={wide ? "auth-card auth-card--wide" : "auth-card"}>
        <Link to="/" className="auth-card__brand" aria-label={`${BRAND.name} - Trang chủ`}>
          <img src={BRAND.logo} alt="" width={44} height={44} />
        </Link>
        <h1>{title}</h1>
        {subtitle && <div className="auth-card__sub">{subtitle}</div>}
        {error && <Alert className="auth-card__error" type="error" showIcon message={error} role="alert" />}
        {children}
        {footer && <div className="auth-card__footer">{footer}</div>}
      </div>
      <Fx scope={ref}>
        {(m, info) => {
          if (info.canIntro && ref.current) m.cardIn(ref.current);
        }}
      </Fx>
      {errorTick > 0 && (
        <Fx scope={ref} deps={[errorTick]}>
          {(m) => {
            m.shake(".auth-card__error");
          }}
        </Fx>
      )}
    </div>
  );
};

export default AuthCard;
