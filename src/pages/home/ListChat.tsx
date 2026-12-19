import { useRef } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert, Avatar, Button, Empty, Skeleton } from "antd";
import { MessageOutlined, UserOutlined } from "@ant-design/icons";
import { callFetchChatList } from "@/config/api";
import { errorMessage, unwrap } from "@/config/queries";
import { backendFileUrl, ENV } from "@/config/env";
import Seo from "@/components/share/seo";
import { Fx } from "@/motion";

/** Danh sách người đã liên hệ (GET /users/listChat/connect: 1 request, đã kèm tên + ảnh) */
const ListChat = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["me", "chat-list"],
    queryFn: () => unwrap(callFetchChatList()),
    staleTime: 0,
    enabled: !!ENV.STREAM_KEY,
  });
  const users = Array.isArray(data) ? data : [];

  return (
    <div className="site-container">
      <Seo title="Tin nhắn" noindex />
      <div className="page-head">
        <h1>Tin nhắn</h1>
        <p>Trao đổi trực tiếp với nhà tuyển dụng / ứng viên đã liên hệ.</p>
      </div>

      {!ENV.STREAM_KEY ? (
        <Alert type="info" showIcon message="Tính năng nhắn tin chưa được bật trên hệ thống này." />
      ) : isPending ? (
        <div className="card">
          <Skeleton avatar active paragraph={{ rows: 1 }} />
        </div>
      ) : isError ? (
        <Alert
          type="error"
          showIcon
          message={errorMessage(error, "Không tải được danh sách tin nhắn.")}
          action={
            <Button size="small" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : users.length ? (
        <div ref={ref} className="chat-list">
          {users.map((u) => (
            <div key={u._id} className="chat-list__item card">
              <Avatar size={48} src={backendFileUrl("avatar", u.avatar) || undefined} icon={<UserOutlined />} />
              <div className="chat-list__info">
                <b>{u.name}</b>
                {u.email && <div className="muted">{u.email}</div>}
              </div>
              <Link to={`/chat/${u._id}`}>
                <Button type="primary" icon={<MessageOutlined />}>
                  Nhắn tin
                </Button>
              </Link>
            </div>
          ))}
          <Fx scope={ref} deps={[users.length]}>
            {(m, info) => {
              if (info.canIntro) m.staggerIn(".chat-list__item");
            }}
          </Fx>
        </div>
      ) : (
        <div className="card">
          <Empty description="Bạn chưa có cuộc trò chuyện nào. Khi nhà tuyển dụng liên hệ, tin nhắn sẽ hiện ở đây." />
        </div>
      )}
    </div>
  );
};

export default ListChat;
