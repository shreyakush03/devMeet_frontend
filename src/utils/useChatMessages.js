import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { BASE_URL } from "./baseurl";
import { getErrorMessage } from "./getErrorMessage";
import { isConnected, onSocket, subscribeStatus } from "./socket";

const POLL_MS = 3000;
const CONNECTED_POLL_MS = 30 * 1000; // only a fallback while messages are pushed
const FIRST_PAGE = 30;
const CATCH_UP_PAGE = 50;

const fetchPage = async (userId, params, signal) => {
    // timeout: some backend error paths never send a response
    const res = await axios.get(BASE_URL + "/chat/" + userId, { params, signal, withCredentials: true, timeout: 30000 });
    if (!Array.isArray(res.data?.data)) throw new Error("Unexpected response from server");
    return res.data;
};

// by _id, oldest first; returns `current` itself when there is nothing new
const merge = (current, incoming) => {
    const known = new Set((current || []).map((message) => message._id));
    const added = incoming.filter((message) => !known.has(message._id));
    if (current && added.length === 0) return current;
    return [...(current || []), ...added].sort((a, b) => (a._id < b._id ? -1 : 1));
};

// the history with one connection, kept up to date while the page is visible
export const useChatMessages = (userId) => {
    const [messages, setMessages] = useState(null);
    const [nextCursor, setNextCursor] = useState(null);
    const [error, setError] = useState(""); // only for the first load
    const [forbidden, setForbidden] = useState(""); // no longer connected
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [olderError, setOlderError] = useState("");
    const pollRef = useRef(() => {});

    // true if the failure means the chat is closed to us
    const checkForbidden = useCallback((err) => {
        if (err?.response?.status !== 403) return false;
        setForbidden(getErrorMessage(err));
        return true;
    }, []);

    useEffect(() => {
        if (forbidden) return;
        const controller = new AbortController();
        let busy = false;
        let again = false; // asked for while busy, after connecting
        let early = []; // pushed before the first page arrived
        // newest _id received by polling; a message we sent does not count,
        // as older ones from the other side may still be on their way
        let synced = null;

        const poll = async () => {
            if (busy || document.hidden || controller.signal.aborted) return;
            busy = true;
            try {
                const first = synced === null;
                let page = await fetchPage(userId, { limit: FIRST_PAGE }, controller.signal);
                let received = page.data;
                const newest = received.at(-1)?._id;
                // go back until the pages reach what we already have, so no gap is left
                while (!first && page.nextCursor && page.data[0]._id > synced) {
                    page = await fetchPage(userId, { limit: CATCH_UP_PAGE, before: page.nextCursor }, controller.signal);
                    received = [...page.data, ...received];
                }
                if (controller.signal.aborted) return;
                if (first) setNextCursor(page.nextCursor);
                synced = newest || synced || "";
                setError("");
                const pushed = early;
                early = [];
                setMessages((current) => merge(current, [...received, ...pushed]));
            } catch (err) {
                // a failed poll is silent, the next one tries again
                if (!controller.signal.aborted && !checkForbidden(err) && synced === null) setError(getErrorMessage(err));
            } finally {
                busy = false;
                if (again) {
                    again = false;
                    poll();
                }
            }
        };

        // `synced` stays put: older messages than a pushed one may be missing
        const offMessage = onSocket("message", (message) => {
            if (message.fromUserId !== userId && message.toUserId !== userId) return;
            if (synced === null) early.push(message);
            else setMessages((current) => merge(current, [message]));
        });

        pollRef.current = poll;
        poll();
        let timer;
        const schedule = () => {
            clearInterval(timer);
            timer = setInterval(poll, isConnected() ? CONNECTED_POLL_MS : POLL_MS);
        };
        schedule();
        const pollSoon = () => {
            if (busy) again = true;
            else poll();
        };
        const offStatus = subscribeStatus(() => {
            schedule();
            if (isConnected()) pollSoon();
        });
        // going offline can also mean blocked or unmatched, which closes the chat
        const offPresence = onSocket("presence", (event) => { if (event.userId === userId && !event.online) pollSoon(); });
        window.addEventListener("focus", poll);
        document.addEventListener("visibilitychange", poll);
        return () => {
            controller.abort();
            clearInterval(timer);
            offMessage();
            offStatus();
            offPresence();
            window.removeEventListener("focus", poll);
            document.removeEventListener("visibilitychange", poll);
        };
    }, [userId, forbidden, checkForbidden]);

    const retry = () => {
        setError("");
        pollRef.current();
    };

    const loadOlder = async () => {
        if (loadingOlder || !nextCursor) return;
        setLoadingOlder(true);
        setOlderError("");
        try {
            const page = await fetchPage(userId, { limit: FIRST_PAGE, before: nextCursor });
            setNextCursor(page.nextCursor);
            setMessages((current) => merge(current, page.data));
        } catch (err) {
            if (!checkForbidden(err)) setOlderError(getErrorMessage(err));
        } finally {
            setLoadingOlder(false);
        }
    };

    // rejects on failure so that the caller can keep the text
    const send = async (text) => {
        try {
            const res = await axios.post(BASE_URL + "/chat/" + userId, { text }, { withCredentials: true, timeout: 30000 });
            if (!res.data?.data?._id) throw new Error("Unexpected response from server");
            setMessages((current) => merge(current, [res.data.data]));
        } catch (err) {
            checkForbidden(err);
            throw err;
        }
    };

    return { messages, error, retry, forbidden, hasOlder: Boolean(nextCursor), loadOlder, loadingOlder, olderError, send };
};
