import { useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import { BASE_URL } from "./baseurl";
import { chatRead, noteRead } from "./chatReads";

const RETRY_MS = 3000;

// tells the server how far the chat with `userId` has been seen, while the page is visible
export const useMarkRead = (userId, messages) => {
    const dispatch = useDispatch();
    const marked = useRef(""); // newest _id the server has confirmed
    const busy = useRef(false);
    const upTo = messages?.findLast((message) => message.fromUserId === userId)?._id;

    useEffect(() => {
        if (!upTo) return;
        const mark = async () => {
            if (busy.current || document.hidden || marked.current >= upTo) return;
            busy.current = true;
            try {
                await axios.post(BASE_URL + "/chat/" + userId + "/read", { upTo }, { withCredentials: true, timeout: 30000 });
                marked.current = upTo;
                noteRead(userId);
                dispatch(chatRead(userId));
            } catch {
                // silent, tried again below
            } finally {
                busy.current = false;
            }
        };
        mark();
        // for a failed call, or a message that arrived during one
        const timer = setInterval(mark, RETRY_MS);
        window.addEventListener("focus", mark);
        document.addEventListener("visibilitychange", mark);
        return () => {
            clearInterval(timer);
            window.removeEventListener("focus", mark);
            document.removeEventListener("visibilitychange", mark);
        };
    }, [userId, upTo, dispatch]);
};
