import { useEffect, useState } from "react";
import { emitSocket, onSocket, useSocketConnected } from "./socket";

const MAX_IDS = 200; // same as the server
const TYPING_MS = 4000;
const NOBODY = {};

// {userId: true} for those of `ids` who are online; empty while not connected
export const usePresence = (ids) => {
    const connected = useSocketConnected();
    const key = [...ids].sort().join(",");
    const [online, setOnline] = useState(NOBODY);

    useEffect(() => {
        if (!connected) return setOnline(NOBODY);
        const wanted = key ? key.split(",") : [];
        const changed = new Set(); // an event is newer than the answer still on its way
        let stopped = false;
        const off = onSocket("presence", ({ userId, online }) => {
            if (!wanted.includes(userId)) return;
            changed.add(userId);
            setOnline((current) => ({ ...current, [userId]: online }));
        });
        for (let start = 0; start < wanted.length; start += MAX_IDS) {
            const userIds = wanted.slice(start, start + MAX_IDS);
            emitSocket("presence", { userIds }, (answer) => {
                if (stopped) return;
                const found = new Set(answer?.online);
                setOnline((current) => ({
                    ...current,
                    ...Object.fromEntries(userIds.filter((id) => !changed.has(id)).map((id) => [id, found.has(id)])),
                }));
            });
        }
        return () => {
            stopped = true;
            off();
        };
    }, [connected, key]);

    return connected ? online : NOBODY;
};

// whether `userId` is typing to us right now
export const useTyping = (userId) => {
    const [typing, setTyping] = useState(false);

    useEffect(() => {
        let timer;
        const stop = () => {
            clearTimeout(timer);
            setTyping(false);
        };
        const offTyping = onSocket("typing", (event) => {
            if (event.userId !== userId) return;
            stop();
            setTyping(true);
            timer = setTimeout(stop, TYPING_MS);
        });
        const offMessage = onSocket("message", (message) => { if (message.fromUserId === userId) stop(); });
        return () => {
            clearTimeout(timer);
            offTyping();
            offMessage();
        };
    }, [userId]);

    return typing;
};
