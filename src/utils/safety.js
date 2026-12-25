import axios from "axios";
import { BASE_URL } from "./baseurl";
import { unhideUser } from "./safetySlice";
import { removeFeed } from "./feedSlice";
import { clearRequests } from "./requestsSlice";
import { clearConnections } from "./connectionsSlice";
import { clearNotifications } from "./notificationsSlice";
import { clearUnread } from "./unreadSlice";

export const SAFETY_REQUEST = { withCredentials: true, timeout: 30000 };

export const blockUser = (userId) => axios.post(BASE_URL + "/blocks", { userId }, SAFETY_REQUEST);

export const unblockUser = (userId) => axios.delete(`${BASE_URL}/blocks/${userId}`, SAFETY_REQUEST);

export const removeConnection = async (userId) => {
    try {
        await axios.delete(`${BASE_URL}/connections/${userId}`, SAFETY_REQUEST);
    } catch (err) {
        if (err?.response?.status !== 404) throw err; // 404: already not connected
    }
};

export const reportUser = (report) => axios.post(BASE_URL + "/reports", report, SAFETY_REQUEST);

// after unblocking: everything is fetched again, so that the person can reappear
export const restoreUser = (dispatch, userId) => {
    dispatch(unhideUser(userId));
    dispatch(removeFeed());
    dispatch(clearRequests());
    dispatch(clearConnections());
    dispatch(clearNotifications());
    dispatch(clearUnread());
};

// for when the focused control has just disappeared along with its row
export const focusAfterRemoval = () => {
    setTimeout(() => {
        if (document.activeElement && document.activeElement !== document.body) return;
        const target = document.querySelector("[data-focus-after-removal]") || document.querySelector("main");
        if (!target) return;
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
    });
};
