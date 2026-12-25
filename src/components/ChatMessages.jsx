import { useEffect, useLayoutEffect, useRef, useState } from "react";

const NEAR_BOTTOM_PX = 100;

const dayLabel = (date) => date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeLabel = (date) => date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const ChatMessages = ({ messages, myId, partnerName, hasOlder, loadOlder, loadingOlder, olderError }) => {
    const listRef = useRef(null);
    const nearBottom = useRef(true);
    const previous = useRef(null); // what was on screen after the last render
    const [hasNew, setHasNew] = useState(false);
    const [announcement, setAnnouncement] = useState(null);

    const scrollToBottom = () => {
        const list = listRef.current;
        list.scrollTop = list.scrollHeight;
        nearBottom.current = true;
        setHasNew(false);
    };

    const handleScroll = () => {
        const list = listRef.current;
        nearBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM_PX;
        if (nearBottom.current) setHasNew(false);
    };

    const elementOf = (id) => listRef.current.querySelector(`[data-id="${id}"]`);

    // also runs when loading older starts, so that the remembered position is current
    useLayoutEffect(() => {
        const list = listRef.current;
        const before = previous.current;

        if (!before) {
            list.scrollTop = list.scrollHeight;
        } else if (before.messages !== messages) {
            // older ones were added above: stay on the message that was first
            if (before.firstId && messages[0]._id !== before.firstId) {
                list.scrollTop += elementOf(before.firstId).offsetTop - before.firstTop;
            }
            const known = new Set(before.messages.map((message) => message._id));
            const arrived = messages.filter((message) => !known.has(message._id) && (!before.firstId || message._id > before.firstId));
            const theirs = arrived.filter((message) => message.fromUserId !== myId);
            if (arrived.length > 0) {
                if (nearBottom.current || theirs.length < arrived.length) scrollToBottom();
                else setHasNew(true);
            }
            if (theirs.length > 0) {
                setAnnouncement({
                    id: theirs.at(-1)._id,
                    text: theirs.length === 1 ? `${partnerName}: ${theirs[0].text}` : `${theirs.length} new messages from ${partnerName}`,
                });
            }
        }

        const firstId = messages[0]?._id;
        previous.current = { messages, firstId, firstTop: firstId ? elementOf(firstId).offsetTop : 0 };
    }, [messages, myId, partnerName, loadingOlder]);

    // stay at the bottom when the list itself changes size
    useEffect(() => {
        const list = listRef.current;
        const observer = new ResizeObserver(() => {
            if (nearBottom.current) list.scrollTop = list.scrollHeight;
        });
        observer.observe(list);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="relative flex-1 min-h-0">
            {/* not live itself, or loading older messages would read them all out */}
            <div
                ref={listRef}
                role="log"
                aria-live="off"
                aria-label={`Messages with ${partnerName}`}
                tabIndex={0}
                onScroll={handleScroll}
                className="relative h-full overflow-y-auto [overflow-anchor:none] py-2">
                {hasOlder && (
                    <div className="flex flex-col items-center gap-1 pb-2">
                        <button type="button" className="btn btn-sm btn-ghost" onClick={loadOlder} disabled={loadingOlder}>
                            {loadingOlder ? "Loading..." : "Load older messages"}
                        </button>
                        {olderError && <p role="alert" className="text-error text-sm break-words max-w-full">{olderError}</p>}
                    </div>
                )}
                {messages.length === 0 && <p className="text-center opacity-70 my-10 break-words">Say hi to {partnerName}</p>}
                {messages.map((message, index) => {
                    const date = new Date(message.createdAt);
                    const newDay = index === 0 || new Date(messages[index - 1].createdAt).toDateString() !== date.toDateString();
                    const mine = message.fromUserId === myId;
                    return (
                        <div key={message._id}>
                            {newDay && <div className="divider text-xs opacity-70">{dayLabel(date)}</div>}
                            <div data-id={message._id} className={`chat ${mine ? "chat-end" : "chat-start"}`}>
                                <div className={`chat-bubble whitespace-pre-wrap wrap-anywhere ${mine ? "chat-bubble-primary" : ""}`}>
                                    <span className="sr-only">{mine ? "You" : partnerName}: </span>
                                    {message.text}
                                </div>
                                <div className="chat-footer opacity-70">
                                    <time dateTime={message.createdAt}>{timeLabel(date)}</time>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
            {hasNew && (
                <button type="button" className="btn btn-sm btn-secondary absolute bottom-2 left-1/2 -translate-x-1/2 shadow" onClick={scrollToBottom}>
                    New messages
                </button>
            )}
            <div role="status" className="sr-only">
                {announcement && <span key={announcement.id}>{announcement.text}</span>}
            </div>
        </div>
    )
}

export default ChatMessages
