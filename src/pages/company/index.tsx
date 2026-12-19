import { Input } from "antd";
import { useSearchParams } from "react-router-dom";
import CompanyCard from "@/components/client/card/company.card";
import Seo from "@/components/share/seo";

const ClientCompanyPage = () => {
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") ?? "";
  return (
    <div className="site-container">
      <Seo title="Danh sách công ty đang tuyển dụng" description="Khám phá các công ty, doanh nghiệp đang tuyển dụng và văn hóa làm việc." path="/cong-ty" />
      <div className="page-head">
        <h1>Công ty đang tuyển dụng</h1>
        <p>Tìm hiểu nhà tuyển dụng trước khi ứng tuyển.</p>
      </div>
      <Input.Search
        size="large"
        allowClear
        defaultValue={q}
        placeholder="Tìm theo tên công ty"
        enterButton="Tìm"
        onSearch={(v) => setSp(v.trim() ? { q: v.trim() } : {})}
        style={{ maxWidth: 520, marginBottom: 16 }}
        aria-label="Tìm công ty"
      />
      <CompanyCard showPagination pageSize={16} keyword={q} title={q ? `Kết quả cho "${q}"` : "Tất cả công ty"} />
    </div>
  );
};

export default ClientCompanyPage;
