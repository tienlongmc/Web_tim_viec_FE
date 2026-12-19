import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Col, Empty, Row, Skeleton, Statistic } from "antd";
import CountUp from "react-countup";
import { callFetchManagementStats } from "@/config/api";
import { errorMessage, unwrap } from "@/config/queries";

const CARDS: { key: "totalUsers" | "totalCompanies" | "totalJobs" | "totalResumes"; title: string }[] = [
  { key: "totalJobs", title: "Tin tuyển dụng" },
  { key: "totalResumes", title: "Hồ sơ ứng tuyển" },
  { key: "totalUsers", title: "Người dùng" },
  { key: "totalCompanies", title: "Công ty" },
];

const formatter = (value: number | string) => <CountUp end={Number(value)} separator="." duration={0.8} />;

/**
 * Tổng quan. BE trả theo vai trò: admin có đủ 4 số, nhà tuyển dụng chỉ có số tin và hồ sơ của công ty mình
 * => chỉ hiện các thẻ có dữ liệu.
 */
const DashboardPage = () => {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["me", "dashboard"],
    queryFn: () => unwrap(callFetchManagementStats()),
    staleTime: 30_000,
  });

  if (isPending)
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 3 }} />
      </Card>
    );
  if (isError)
    return (
      <Alert
        type="error"
        showIcon
        message={errorMessage(error, "Không tải được số liệu tổng quan.")}
        action={
          <Button size="small" onClick={() => refetch()}>
            Thử lại
          </Button>
        }
      />
    );

  const cards = CARDS.filter((c) => typeof data?.[c.key] === "number");
  // backend cũ không trả số liệu cho trang này
  if (!cards.length) return <Empty description="Chưa có số liệu tổng quan" />;
  return (
    <Row gutter={[16, 16]}>
      {cards.map((c) => (
        <Col key={c.key} xs={24} sm={12} lg={6}>
          <Card bordered={false}>
            <Statistic title={c.title} value={data?.[c.key]} formatter={formatter} />
          </Card>
        </Col>
      ))}
    </Row>
  );
};

export default DashboardPage;
