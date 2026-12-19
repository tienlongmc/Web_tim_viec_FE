import { IUser } from "@/types/backend";
import { Badge, Descriptions, Drawer } from "antd";
import dayjs from 'dayjs';

const GENDER_LABEL: Record<string, string> = { MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác" };

interface IProps {
    onClose: (v: boolean) => void;
    open: boolean;
    dataInit: IUser | null;
    setDataInit: (v: any) => void;
}
const ViewDetailUser = (props: IProps) => {
    const { onClose, open, dataInit, setDataInit } = props;
    // danh sách trả role dạng { _id, name }; dữ liệu cũ có thể chỉ là mã => không đưa nguyên object vào giao diện
    const role = dataInit?.role as IUser["role"] | string | undefined;
    const roleName = typeof role === "string" ? role : role?.name;

    return (
        <>
            <Drawer
                title="Thông tin người dùng"
                placement="right"
                onClose={() => { onClose(false); setDataInit(null) }}
                open={open}
                width="min(560px, 100vw)"
                maskClosable={false}
            >
                <Descriptions title="" bordered column={2} layout="vertical">
                    <Descriptions.Item label="Tên hiển thị">{dataInit?.name}</Descriptions.Item>
                    <Descriptions.Item label="Email">{dataInit?.email}</Descriptions.Item>

                    <Descriptions.Item label="Giới tính">{GENDER_LABEL[dataInit?.gender ?? ""] ?? dataInit?.gender}</Descriptions.Item>
                    <Descriptions.Item label="Tuổi">{dataInit?.age}</Descriptions.Item>

                    <Descriptions.Item label="Vai trò" >
                        <Badge status="processing" text={roleName || "-"} />
                    </Descriptions.Item>
                    <Descriptions.Item label="Địa chỉ" >{dataInit?.address}</Descriptions.Item>
                    <Descriptions.Item label="Thông tin công ty" span={2}>
                        Id: {dataInit?.company?._id ?? "-"}
                        <br />
                        Tên: {dataInit?.company?.name ?? "-"}
                        <br />
                    </Descriptions.Item>
                    <Descriptions.Item label="Ngày tạo">{dataInit && dataInit.createdAt ? dayjs(dataInit.createdAt).format('DD-MM-YYYY HH:mm:ss') : ""}</Descriptions.Item>
                    <Descriptions.Item label="Ngày sửa">{dataInit && dataInit.updatedAt ? dayjs(dataInit.updatedAt).format('DD-MM-YYYY HH:mm:ss') : ""}</Descriptions.Item>

                </Descriptions>
            </Drawer>
        </>
    )
}

export default ViewDetailUser;