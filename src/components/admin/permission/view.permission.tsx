import { IPermission } from "@/types/backend";
import { Descriptions, Drawer } from "antd";
import dayjs from 'dayjs';

interface IProps {
    onClose: (v: boolean) => void;
    open: boolean;
    dataInit: IPermission | null;
    setDataInit: (v: any) => void;
}
const ViewDetailPermission = (props: IProps) => {
    const { onClose, open, dataInit, setDataInit } = props;

    return (
        <>
            <Drawer
                title="Thông tin quyền hạn"
                placement="right"
                onClose={() => { onClose(false); setDataInit(null) }}
                open={open}
                width="min(560px, 100vw)"
                maskClosable={false}
            >
                <Descriptions title="" bordered column={2} layout="vertical">
                    <Descriptions.Item label="Tên quyền hạn">{dataInit?.name}</Descriptions.Item>
                    <Descriptions.Item label="Đường dẫn API">{dataInit?.apiPath}</Descriptions.Item>

                    <Descriptions.Item label="Phương thức">{dataInit?.method}</Descriptions.Item>
                    <Descriptions.Item label="Nhóm chức năng">{dataInit?.module}</Descriptions.Item>

                    <Descriptions.Item label="Ngày tạo">{dataInit && dataInit.createdAt ? dayjs(dataInit.createdAt).format('DD-MM-YYYY HH:mm:ss') : ""}</Descriptions.Item>
                    <Descriptions.Item label="Ngày sửa">{dataInit && dataInit.updatedAt ? dayjs(dataInit.updatedAt).format('DD-MM-YYYY HH:mm:ss') : ""}</Descriptions.Item>

                </Descriptions>
            </Drawer>
        </>
    )
}

export default ViewDetailPermission;