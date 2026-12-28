import { useEffect } from "react";
import axios from "axios";
import { BASE_URL } from "./baseurl";
import { nextSequence, readSince } from "./chatReads";
import { REFRESH_EVENT } from "./socket";

const POLL_MS = 15 * 1000;

// GET `path` now, on return to the window, when the socket reports news, and every 15 seconds while it is visible.
// Also starts over when `key` changes. `onData` must be stable; its `isStale(userId)`
// says that the chat with that user was marked read after the request was made.
export const usePoll = (path, onData, key) => {
    useEffect(() => {
        let applied = 0; // an older answer never replaces a newer one
        let stopped = false; // none counts after leaving
        const load = async () => {
            if (document.hidden) return;
            const request = nextSequence();
            try {
                const res = await axios.get(BASE_URL + path, { withCredentials: true, timeout: 30000 });
                if (stopped || request < applied || !Array.isArray(res.data?.data)) return;
                applied = request;
                onData(res.data, (userId) => readSince(userId, request));
            } catch {
                // in the background: keep what is shown and try again next time
            }
        };
        load();
        const timer = setInterval(load, POLL_MS);
        window.addEventListener("focus", load);
        window.addEventListener(REFRESH_EVENT, load);
        document.addEventListener("visibilitychange", load);
        return () => {
            stopped = true;
            clearInterval(timer);
            window.removeEventListener("focus", load);
            window.removeEventListener(REFRESH_EVENT, load);
            document.removeEventListener("visibilitychange", load);
        };
    }, [path, onData, key]);
};
