import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CallControls, SpeakerLayout, StreamCall, StreamTheme, StreamVideo, StreamVideoClient } from "@stream-io/video-react-sdk";
import type { Call } from "@stream-io/video-react-sdk";
import "@stream-io/video-react-sdk/dist/css/styles.css";
import { Button, Result } from "antd";
import { callChatToken } from "@/config/api";
import { backendFileUrl, ENV } from "@/config/env";
import { useAppSelector } from "@/redux/hooks";
import ChatLoader from "@/components/ChatLoader";
import Seo from "@/components/share/seo";

type Status = "connecting" | "ready" | "error";

const CallPage = () => {
  const { channelId = "" } = useParams<{ channelId: string }>();
  const navigate = useNavigate();
  const authUser = useAppSelector((s) => s.account.user);
  const [client, setClient] = useState<StreamVideoClient | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [status, setStatus] = useState<Status>("connecting");

  const { data: token, isError: tokenError } = useQuery({
    queryKey: ["me", "stream-token"],
    queryFn: callChatToken,
    enabled: !!ENV.STREAM_KEY && !!authUser._id,
    staleTime: 10 * 60_000,
  });

  useEffect(() => {
    if (!ENV.STREAM_KEY || !authUser._id || !token || !channelId) return;
    let active = true;
    const videoClient = new StreamVideoClient({
      apiKey: ENV.STREAM_KEY,
      user: { id: authUser._id, name: authUser.name, image: backendFileUrl("avatar", authUser.avatar) || undefined },
      token,
    });
    const activeCall = videoClient.call("default", channelId);
    setStatus("connecting");

    activeCall
      .join({ create: true })
      .then(() => {
        if (!active) return;
        setClient(videoClient);
        setCall(activeCall);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        console.error("[call]", err);
        if (active) setStatus("error");
      });

    return () => {
      active = false;
      activeCall.leave().catch(() => undefined);
      videoClient.disconnectUser().catch(() => undefined);
    };
  }, [authUser._id, authUser.name, authUser.avatar, channelId, token]);

  const back = (
    <Link to="/listchat">
      <Button type="primary">Về danh sách tin nhắn</Button>
    </Link>
  );

  if (!ENV.STREAM_KEY)
    return <Result status="info" title="Tính năng gọi video chưa được bật" subTitle="Quản trị viên chưa cấu hình dịch vụ gọi video." extra={back} />;
  if (tokenError || status === "error")
    return (
      <Result
        status="warning"
        title="Không vào được cuộc gọi"
        subTitle="Kiểm tra mạng, quyền micro / camera của trình duyệt rồi thử lại."
        extra={[
          <Button key="r" onClick={() => window.location.reload()}>
            Thử lại
          </Button>,
          <span key="b">{back}</span>,
        ]}
      />
    );
  if (status !== "ready" || !client || !call) return <ChatLoader text="Đang vào cuộc gọi..." />;

  return (
    <div className="call-page">
      <Seo title="Gọi video" noindex />
      <StreamVideo client={client}>
        <StreamTheme>
          <StreamCall call={call}>
            <div className="call-page__stage">
              <SpeakerLayout />
              <CallControls onLeave={() => navigate("/listchat")} />
            </div>
          </StreamCall>
        </StreamTheme>
      </StreamVideo>
    </div>
  );
};

export default CallPage;
