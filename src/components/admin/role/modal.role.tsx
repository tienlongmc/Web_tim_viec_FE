import { FooterToolbar, ModalForm, ProCard, ProFormSwitch, ProFormText, ProFormTextArea } from "@ant-design/pro-components";
import { Col, Form, Row, message, notification } from "antd";
import { callCreateRole, callFetchPermission, callUpdateRole } from "@/config/api";
import { IPermission } from "@/types/backend";
import { CheckSquareOutlined } from "@ant-design/icons";
import ModuleApi from "./module.api";
import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { resetSingleRole } from "@/redux/slice/roleSlide";
import { useOpenSession } from "@/hooks/use-open-session";

interface IProps {
    openModal: boolean;
    setOpenModal: (v: boolean) => void;
    reloadTable: () => void;
}



const RoleForm = (props: IProps) => {
    const { openModal, setOpenModal, reloadTable } = props;
    const singleRole = useAppSelector(state => state.role.singleRole);
    const dispatch = useAppDispatch();

    const [form] = Form.useForm();

    const [listPermissions, setListPermissions] = useState<{
        module: string;
        permissions: IPermission[]
    }[] | null>(null);

    /** Gom quyền theo module (không dùng lodash để chunk trang này nhẹ) */
    const groupByPermission = (data: (IPermission | string)[] | undefined) => {
        const groups = new Map<string, IPermission[]>();
        (data ?? []).forEach((p) => {
            if (typeof p === "string") return;
            const key = p.module ?? "";
            groups.set(key, [...(groups.get(key) ?? []), p]);
        });
        return [...groups.entries()].map(([module, permissions]) => ({ module, permissions }));
    }

    useEffect(() => {
        const init = async () => {
            // lấy đủ mọi trang: quyền nào không hiện ở đây thì khi lưu vai trò sẽ bị gỡ khỏi vai trò đó
            const all: IPermission[] = [];
            for (let page = 1; page <= 20; page++) {
                const res = await callFetchPermission(`current=${page}&pageSize=100`);
                if (!res.data?.result) break;
                all.push(...res.data.result);
                if (page >= (res.data.meta?.pages ?? 1)) break;
            }
            if (all.length) setListPermissions(groupByPermission(all));
        }
        init();
    }, [])

    useEffect(() => {
        if (listPermissions?.length && singleRole?._id) {
            form.setFieldsValue({
                name: singleRole.name,
                isActive: singleRole.isActive,
                description: singleRole.description
            })
            const userPermissions = groupByPermission(singleRole.permissions);

            listPermissions.forEach(x => {
                let allCheck = true;
                x.permissions?.forEach(y => {
                    const temp = userPermissions.find(z => z.module === x.module);

                    if (temp) {
                        const isExist = temp.permissions.find(k => k._id === y._id);
                        if (isExist) {
                            form.setFieldValue(["permissions", y._id as string], true);
                        } else allCheck = false;
                    } else {
                        allCheck = false;
                    }
                })
                form.setFieldValue(["permissions", x.module], allCheck)
            })
        }
    }, [listPermissions, singleRole])

    const submitRole = async (valuesForm: any) => {
        const { description, isActive, name, permissions } = valuesForm;
        const checkedPermissions = [];

        if (permissions) {
            for (const key in permissions) {
                if (key.match(/^[0-9a-fA-F]{24}$/) && permissions[key] === true) {
                    checkedPermissions.push(key);
                }
            }
        }

        if (singleRole?._id) {
            //update
            const role = {
                name, description, isActive, permissions: checkedPermissions
            }
            const res = await callUpdateRole(role, singleRole._id);
            if (res.data) {
                message.success("Cập nhật vai trò thành công");
                handleReset();
                reloadTable();
            } else {
                notification.error({
                    message: 'Có lỗi xảy ra',
                    description: res.message
                });
            }
        } else {
            //create
            const role = {
                name, description, isActive, permissions: checkedPermissions
            }
            const res = await callCreateRole(role);
            if (res.data) {
                message.success("Thêm vai trò thành công");
                handleReset();
                reloadTable();
            } else {
                notification.error({
                    message: 'Có lỗi xảy ra',
                    description: res.message
                });
            }
        }
    }

    const handleReset = async () => {
        form.resetFields();
        setOpenModal(false);
        dispatch(resetSingleRole({}));
    }

    return (
        <>
            <ModalForm
                title={<>{singleRole?._id ? "Cập nhật vai trò" : "Thêm vai trò"}</>}
                open={openModal}
                modalProps={{
                    onCancel: () => { handleReset() },
                    afterClose: () => handleReset(),
                    destroyOnClose: true,
                    width: "min(900px, 100%)",
                    keyboard: false,
                    maskClosable: false,

                }}
                scrollToFirstError={true}
                preserve={false}
                form={form}
                onFinish={submitRole}
                submitter={{
                    render: (_: any, dom: any) => <FooterToolbar>{dom}</FooterToolbar>,
                    submitButtonProps: {
                        icon: <CheckSquareOutlined />
                    },
                    searchConfig: {
                        resetText: "Hủy",
                        submitText: <>{singleRole?._id ? "Cập nhật" : "Tạo mới"}</>,
                    }
                }}
            >
                <Row gutter={16}>
                    <Col lg={12} md={12} sm={24} xs={24}>
                        <ProFormText
                            label="Tên vai trò"
                            name="name"
                            rules={[
                                { required: true, message: 'Vui lòng không bỏ trống' },
                            ]}
                            placeholder="Nhập tên vai trò"
                        />
                    </Col>
                    <Col lg={12} md={12} sm={24} xs={24}>
                        <ProFormSwitch
                            label="Trạng thái"
                            name="isActive"
                            checkedChildren="Bật"
                            unCheckedChildren="Tắt"
                            initialValue={true}
                            fieldProps={{
                                defaultChecked: true,
                            }}
                        />
                    </Col>

                    <Col span={24}>
                        <ProFormTextArea
                            label="Mô tả"
                            name="description"
                            rules={[{ required: true, message: 'Vui lòng không bỏ trống' }]}
                            placeholder="Vai trò này dành cho ai, được làm những gì"
                            fieldProps={{
                                autoSize: { minRows: 2 }
                            }}
                        />
                    </Col>
                    <Col span={24}>
                        <ProCard
                            title="Quyền hạn"
                            subTitle="Các quyền hạn được phép cho vai trò này"
                            headStyle={{ color: 'var(--brand-dark)' }}
                            style={{ marginBottom: 20 }}
                            headerBordered
                            size="small"
                            bordered
                        >
                            <ModuleApi
                                form={form}
                                listPermissions={listPermissions}
                            />

                        </ProCard>

                    </Col>
                </Row>
            </ModalForm>
        </>
    )
}

/**
 * Mỗi lần mở là một form mới hoàn toàn. Form cũ giữ lại giá trị của lần mở trước:
 * sửa một mục rồi bấm "Thêm mới" thì các ô vẫn còn dữ liệu của mục vừa sửa.
 */
const ModalRole = (props: IProps) => {
    const session = useOpenSession(props.openModal);
    return <RoleForm key={session} {...props} />;
};

export default ModalRole;
