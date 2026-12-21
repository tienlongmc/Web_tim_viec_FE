import { useRef, useState } from "react";
import { Tag } from "antd";
import { ActionType, ProColumns, ProFormSelect } from "@ant-design/pro-components";
import dayjs from "dayjs";
import { stringifyQuery } from "@/config/qs";
import DataTable from "@/components/client/data-table";
import ViewDetailResume, { RESUME_STATUS_OPTIONS } from "@/components/admin/resume/view.resume";
import Access from "@/components/share/access";
import { ALL_PERMISSIONS } from "@/config/permissions";
import { getAppRole } from "@/config/roles";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { useLoadErrorNotice } from "@/hooks/use-load-error-notice";
import { fetchResume } from "@/redux/slice/resumeSlide";
import { IResume } from "@/types/backend";

const STATUS_COLOR: Record<string, string> = { PENDING: "default", REVIEWING: "processing", APPROVED: "success", REJECTED: "error" };
const statusLabel = (s: string) => RESUME_STATUS_OPTIONS.find((o) => o.value === s)?.label ?? s;

/** Danh sách hồ sơ ứng tuyển. Nhà tuyển dụng chỉ thấy hồ sơ của công ty mình (BE cũng tự giới hạn). */
const ResumePage = () => {
  const tableRef = useRef<ActionType>();
  const dispatch = useAppDispatch();
  const isFetching = useAppSelector((state) => state.resume.isFetching);
  useLoadErrorNotice(useAppSelector((state) => state.resume.error));
  const meta = useAppSelector((state) => state.resume.meta);
  const resumes = useAppSelector((state) => state.resume.result);
  const user = useAppSelector((state) => state.account.user);
  const employerCompanyId = getAppRole(user.role) === "employer" ? user.company?._id : undefined;
  const [dataInit, setDataInit] = useState<IResume | null>(null);
  const [openViewDetail, setOpenViewDetail] = useState(false);

  const reloadTable = () => {
    tableRef?.current?.reload();
  };

  const columns: ProColumns<IResume>[] = [
    {
      title: "Ứng viên",
      dataIndex: "email",
      hideInSearch: true,
      render: (_dom, record) => (
        <a
          role="button"
          tabIndex={0}
          onClick={() => {
            setDataInit(record);
            setOpenViewDetail(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setDataInit(record);
              setOpenViewDetail(true);
            }
          }}
        >
          {record.email || record._id}
        </a>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      sorter: true,
      render: (_dom, record) => <Tag color={STATUS_COLOR[record.status]}>{statusLabel(record.status)}</Tag>,
      renderFormItem: () => <ProFormSelect showSearch mode="multiple" allowClear options={RESUME_STATUS_OPTIONS} placeholder="Chọn trạng thái" />,
    },
    { title: "Vị trí", dataIndex: ["jobId", "name"], hideInSearch: true },
    { title: "Công ty", dataIndex: ["companyId", "name"], hideInSearch: true },
    {
      title: "Ngày nộp",
      dataIndex: "createdAt",
      width: 170,
      sorter: true,
      hideInSearch: true,
      render: (_dom, record) => <>{dayjs(record.createdAt).format("DD/MM/YYYY HH:mm")}</>,
    },
    {
      title: "Ngày cập nhật",
      dataIndex: "updatedAt",
      width: 170,
      sorter: true,
      hideInSearch: true,
      render: (_dom, record) => <>{dayjs(record.updatedAt).format("DD/MM/YYYY HH:mm")}</>,
    },
  ];

  const buildQuery = (params: any, sort: any) => {
    const clone = { ...params };
    if (clone?.status?.length) clone.status = clone.status.join(",");
    else delete clone.status;
    if (employerCompanyId) clone.companyId = employerCompanyId;

    let sortBy = "sort=-updatedAt";
    for (const key of ["status", "createdAt", "updatedAt"]) {
      if (sort?.[key]) sortBy = sort[key] === "ascend" ? `sort=${key}` : `sort=-${key}`;
    }
    // populate tên vị trí + công ty; KHÔNG có dấu cách trong fields (aqp tách theo dấu phẩy)
    return `${stringifyQuery(clone)}&${sortBy}&populate=companyId,jobId&fields=companyId._id,companyId.name,companyId.logo,jobId._id,jobId.name`;
  };

  return (
    <div>
      <Access permission={ALL_PERMISSIONS.RESUMES.GET_PAGINATE}>
        <DataTable<IResume>
          actionRef={tableRef}
          headerTitle="Danh sách hồ sơ ứng tuyển"
          rowKey="_id"
          loading={isFetching}
          columns={columns}
          dataSource={resumes}
          request={async (params, sort): Promise<any> => {
            await dispatch(fetchResume({ query: buildQuery(params, sort) }));
          }}
          scroll={{ x: true }}
          pagination={{
            current: meta.current,
            pageSize: meta.pageSize,
            showSizeChanger: true,
            total: meta.total,
            showTotal: (total, range) => (
              <div>
                {range[0]}-{range[1]} trên {total} dòng
              </div>
            ),
          }}
          rowSelection={false}
          toolBarRender={false}
        />
      </Access>
      <ViewDetailResume open={openViewDetail} onClose={setOpenViewDetail} dataInit={dataInit} setDataInit={setDataInit} reloadTable={reloadTable} />
    </div>
  );
};

export default ResumePage;
