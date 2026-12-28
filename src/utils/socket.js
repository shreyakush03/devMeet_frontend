import { useEffect, useSyncExternalStore } from "react";
import { useDispatch } from "react-redux";
import { BASE_URL } from "./baseurl";
import { chatRead, noteRead } from "./chatReads";

export const REFRESH_EVENT = "devmeet:refresh"; // usePoll fetches when it fires
const RETRY_MS = 5000;
const MAX_RETRY_MS = 60 * 1000;

let socket = null; // one for the whole app, only while signed in
let connected = false;
let refreshTimer = null;
const statusListeners = new Set();
const listeners = new Map(); // event -> Set of handlers, kept across sockets

const setConnected = (value) => {
    connected = value;
    statusListeners.forEach((listener) => listener());
};

export const isConnected = () => connected;
export const subscribeStatus = (listener) => {
    statusListeners.add(listener);
    return () => statusListeners.delete(listener);
};
export const useSocketConnected = () => useSyncExternalStore(subscribeStatus, isConnected);

export const onSocket = (event, handler) => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
    return () => listeners.get(event).delete(handler);
};

// dropped while offline: what is said here would be out of date later
export const emitSocket = (event, ...args) => {
    if (socket?.connected) socket.emit(event, ...args);
};

// for after a password change, which brings a new cookie
export const reconnectSocket = () => {
    socket?.disconnect();
    socket?.connect();
};

// a burst of events makes one round of requests
const refreshPolls = (delay = 300) => {
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => {
        refreshTimer = null;
        window.dispatchEvent(new Event(REFRESH_EVENT));
    }, delay);
};

// connects while `userId` is set; used once, by the layout
export const useSocket = (userId) => {
    const dispatch = useDispatch();

    useEffect(() => {
        if (!userId) return;
        let stopped = false;
        let own = null;
        let retryTimer = null;
        let retryMs = RETRY_MS;

        // socket.io gives up when the server refuses or drops us, so retry slowly. The polls
        // notice an ended session; the delay lets a new cookie arrive first
        const retryLater = () => {
            refreshPolls(2000);
            clearTimeout(retryTimer);
            retryTimer = setTimeout(() => own.connect(), retryMs);
            retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
        };

        // loaded here to keep it out of the way of the login page
        import("socket.io-client").then(({ io }) => {
            if (stopped) return;
            const url = new URL(BASE_URL, window.location.origin);
            own = io(url.origin, { path: url.pathname.replace(/\/+$/, "") + "/socket.io", withCredentials: true });
            socket = own;
            own.on("connect", () => {
                clearTimeout(retryTimer);
                retryMs = RETRY_MS;
                setConnected(true);
                refreshPolls();
            });
            own.on("disconnect", (reason) => {
                setConnected(false);
                if (reason === "io server disconnect") retryLater();
            });
            // while `active`, it is a network failure which socket.io retries by itself
            own.on("connect_error", () => { if (!own.active) retryLater(); });
            own.on("message", () => refreshPolls());
            own.on("sprint", () => refreshPolls());
            own.on("read", ({ userId: partnerId }) => {
                noteRead(partnerId);
                dispatch(chatRead(partnerId));
                refreshPolls();
            });
            own.onAny((event, payload) => listeners.get(event)?.forEach((handler) => handler(payload)));
        }).catch(() => {
            // the polls carry on without it
        });

        return () => {
            stopped = true;
            clearTimeout(retryTimer);
            clearTimeout(refreshTimer);
            refreshTimer = null;
            own?.disconnect();
            if (socket === own) socket = null;
            setConnected(false);
        };
    }, [userId, dispatch]);
};
