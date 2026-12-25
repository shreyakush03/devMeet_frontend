import { hideUser } from "./safetySlice";

// `list` itself when nothing in it is hidden, so that unchanged state keeps its identity
const without = (list, isHidden) => (list.some(isHidden) ? list.filter((item) => !isHidden(item)) : list);

// takes hidden people out of every slice that lists them, whenever it was filled
export const pruneHidden = (state, action) => {
    const { hidden, feed, connections, requests, unread, notifications } = state;
    if (Object.keys(hidden).length === 0) return state;
    const next = { ...state };

    if (feed) {
        const users = without(feed.users, (user) => hidden[user._id]);
        // nobody left after hiding someone: fetch again
        if (users !== feed.users) next.feed = users.length || !hideUser.match(action) ? { ...feed, users } : null;
    }
    // null entries are deleted accounts
    if (connections) next.connections = without(connections, (user) => hidden[user?._id]);
    if (requests) next.requests = without(requests, (request) => hidden[request.fromUserId?._id]);
    if (unread && Object.keys(unread).some((id) => hidden[id])) {
        next.unread = Object.fromEntries(Object.entries(unread).filter(([id]) => !hidden[id]));
    }
    if (notifications) {
        // a message notification has the sender's id as its own
        const data = without(notifications.data, (item) => hidden[item.user?._id] || (item.type === "message" && hidden[item._id]));
        if (data !== notifications.data) {
            next.notifications = { data, total: notifications.total - (notifications.data.length - data.length) };
        }
    }
    return next;
};
