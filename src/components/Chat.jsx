import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, Navigate, useParams } from "react-router-dom";
import Avatar from "./Avatar";
import ChatComposer from "./ChatComposer";
import ChatMessages from "./ChatMessages";
import ErrorState from "./ErrorState";
import OnlineDot from "./OnlineDot";
import SafetyActions from "./SafetyActions";
import Spinner from "./Spinner";
import { addConnections } from "../utils/connectionsSlice";
import { useChatMessages } from "../utils/useChatMessages";
import { useLoad } from "../utils/useLoad";
import { useMarkRead } from "../utils/useMarkRead";
import { emitSocket } from "../utils/socket";
import { usePresence, useTyping } from "../utils/useLiveStatus";

const NotConnected = ({ message }) => (
    <div className="text-center my-6">
        <p role="alert" className="font-semibold break-words">{message}</p>
        <Link to="/connections" className="btn btn-primary mt-3">Go to Connections</Link>
    </div>
)

const Conversation = ({ partner, onForbidden }) => {
    const myId = useSelector((store) => store.user?._id);
    const { messages, error, retry, forbidden, send, ...older } = useChatMessages(partner._id);
    useMarkRead(partner._id, forbidden ? null : messages);
    const typing = useTyping(partner._id);

    useEffect(() => { if (forbidden) onForbidden(); }, [forbidden, onForbidden]);

    if (!messages) {
        if (forbidden) return <NotConnected message={forbidden} />;
        return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />;
    }

    return (
        <>
            <ChatMessages messages={messages} myId={myId} partnerName={partner.firstName} {...older} />
            {forbidden
                ? <NotConnected message={forbidden} />
                : (
                    <>
                        {/* always takes its line, so that nothing jumps */}
                        <p role="status" className="h-4 shrink-0 text-xs opacity-70 truncate">{typing && `${partner.firstName} is typing…`}</p>
                        <ChatComposer partnerName={partner.firstName} onSend={send} onType={() => emitSocket("typing", { userId: partner._id })} />
                    </>
                )}
        </>
    )
}

const ChatView = ({ userId }) => {
    const connections = useSelector((store) => store.connections);
    // null entries are deleted accounts
    const partner = connections?.find((user) => user?._id === userId);
    const hidden = useSelector((store) => Boolean(store.hidden[userId]));
    const { error, retry } = useLoad("/user/connection", addConnections, !partner && !hidden);

    const [closed, setClosed] = useState(false); // the server says we are no longer connected
    const close = useCallback(() => setClosed(true), []);
    const online = usePresence(partner && !closed ? [userId] : []);

    // the list we came from may have been scrolled down
    useEffect(() => { window.scrollTo(0, 0); }, []);

    // just blocked or removed
    if (hidden) return <Navigate to="/connections" replace />;

    if (!partner) {
        if (error) return <ErrorState message={error} onRetry={retry} />;
        if (!connections) return <Spinner />;
        return <NotConnected message="You can only chat with your connections." />;
    }

    return (
        // the screen below the 4rem navbar; the footer is further down
        <div className="w-full max-w-2xl mx-auto flex flex-col h-[calc(100dvh-4rem)] min-h-96 py-3">
            <div className="flex items-center gap-3 pb-2 border-b border-base-content/20">
                <Link to="/connections" className="btn btn-ghost btn-sm btn-circle" aria-label="Back to connections">
                    <span aria-hidden="true">&larr;</span>
                </Link>
                <div className="relative shrink-0">
                    <Avatar user={partner} className="w-10 h-10" />
                    {!closed && online[userId] && <OnlineDot />}
                </div>
                <div className="flex-1 min-w-0">
                    <h1 className="font-semibold truncate">{partner.firstName} {partner.lastName}</h1>
                    {partner.username && <p className="text-sm opacity-70 truncate">@{partner.username}</p>}
                </div>
                <SafetyActions user={partner} connected />
            </div>
            <Conversation partner={partner} onForbidden={close} />
        </div>
    )
}

// keyed, so that messages and drafts never carry over to another chat
const Chat = () => {
    const { userId } = useParams();
    return <ChatView key={userId} userId={userId} />
}

export default Chat
