import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Channel as ChannelUI, ChannelHeader, Chat, MessageInput, MessageList, Thread, Window } from "stream-chat-react";
import { StreamChat } from "stream-chat";
import type { Channel as StreamChannel } from "stream-chat";
import { App, Button, Result } from "antd";
import { ArrowLeftOutlined, VideoCameraOutlined } from "@ant-design/icons";
import { useAppSelector } from "@/redux/hooks";
import { callChatToken } from "@/config/api";
import { backendFileUrl, ENV } from "@/config/env";
import ChatLoader from "@/components/ChatLoader";
import Seo from "@/components/share/seo";
import "stream-chat-react/dist/css/v2/index.css";

type Status = "connecting" | "ready" | "error";

const ChatPage = () => {
  const { id: targetUserId = "" } = useParams<{ id: string }>();
  const { message } = App.useApp();
  const authUser = useAppSelector((s) => s.account.user);
  const [client, setClient] = useState<StreamChat | null>(null);
  const [channel, setChannel] = useState<StreamChannel | null>(null);
  const [status, setStatus] = useState<Status>("connecting");

  const { data: token, isError: tokenError } = useQuery({
    queryKey: ["me", "stream-token"],
    queryFn: callChatToken,
    enabled: !!ENV.STREAM_KEY && !!authUser._id,
    staleTime: 10 * 60_000,
  });

  useEffect(() => {
    if (!ENV.STREAM_KEY || !authUser._id || !targetUserId || !token) return;
    let active = true;
    let current: StreamChannel | null = null;
    const chat = StreamChat.getInstance(ENV.STREAM_KEY);
    setStatus("connecting");

    (async () => {
      try {
        if (chat.userID !== authUser._id) {
          if (chat.userID) await chat.disconnectUser();
          await chat.connectUser(
            { id: authUser._id, name: authUser.name, image: backendFileUrl("avatar", authUser.avatar) || undefined },
            token
          );
        }
        const channelId = [authUser._id, targetUserId].sort().join("-");
        current = chat.channel("messaging", channelId, { members: [authUser._id, targetUserId] });
        await current.watch();
        if (!active) return;
        setClient(chat);
        setChannel(current);
        setStatus("ready");
      } catch (err) {
        console.error("[chat]", err);
        if (active) setStatus("error");
      }
    })();

    return () => {
      active = false;
      current?.stopWatching().catch(() => undefined);
    };
  }, [authUser._id, authUser.name, authUser.avatar, token, targetUserId]);

  // rời trang chat: ngắt kết nối để không giữ websocket
  useEffect(
    () => () => {
      if (ENV.STREAM_KEY) StreamChat.getInstance(ENV.STREAM_KEY).disconnectUser().catch(() => undefined);
    },
    []
  );

  const startVideoCall = async () => {
    if (!channel || !client) return;
    if (client.wsConnection?.isHealthy === false || !client.userID) {
      message.error("Kết nối chat đã ngắt, vui lòng tải lại trang.");
      return;
    }
    const callUrl = `${window.location.origin}/call/${channel.id}`;
    try {
      await channel.sendMessage({ text: `Mình vừa mở cuộc gọi video, tham gia tại: ${callUrl}` });
      message.success("Đã gửi link gọi video");
    } catch {
      message.error("Không gửi được link gọi video");
    }
  };

  const back = (
    <Link to="/listchat">
      <Button type="primary">Về danh sách tin nhắn</Button>
    </Link>
  );

  if (!ENV.STREAM_KEY)
    return <Result status="info" title="Tính năng nhắn tin chưa được bật" subTitle="Quản trị viên chưa cấu hình dịch vụ chat." extra={back} />;
  if (tokenError || status === "error")
    return (
      <Result
        status="warning"
        title="Không kết nối được chat"
        subTitle="Vui lòng kiểm tra mạng rồi thử lại."
        extra={[
          <Button key="r" onClick={() => window.location.reload()}>
            Thử lại
          </Button>,
          <span key="b">{back}</span>,
        ]}
      />
    );
  if (status !== "ready" || !client || !channel) return <ChatLoader />;

  return (
    <div className="site-container chat-page">
      <Seo title="Trò chuyện" noindex />
      <div className="chat-page__bar">
        <Link to="/listchat" aria-label="Về danh sách tin nhắn">
          <Button type="text" icon={<ArrowLeftOutlined />}>
            Tin nhắn
          </Button>
        </Link>
        <Button icon={<VideoCameraOutlined />} onClick={startVideoCall}>
          Gọi video
        </Button>
      </div>
      <div className="chat-page__body card">
        <Chat client={client}>
          <ChannelUI channel={channel}>
            <Window>
              <ChannelHeader />
              <MessageList />
              <MessageInput focus />
            </Window>
            <Thread />
          </ChannelUI>
        </Chat>
      </div>
    </div>
  );
};

export default ChatPage;
