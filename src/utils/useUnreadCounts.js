import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUnread } from "./unreadSlice";
import { usePoll } from "./usePoll";

// {userId: count} of unread messages, or null until fetched
export const useUnreadCounts = () => {
    const dispatch = useDispatch();

    const store = useCallback((body, isStale) => {
        const current = body.data.filter((item) => !isStale(item.userId));
        dispatch(setUnread(Object.fromEntries(current.map(({ userId, count }) => [userId, count]))));
    }, [dispatch]);
    usePoll("/chat/unread", store);

    return useSelector((state) => state.unread);
};
