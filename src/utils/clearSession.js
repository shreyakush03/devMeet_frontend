import { removeUser } from "./userSlice";
import { removeFeed } from "./feedSlice";
import { clearRequests } from "./requestsSlice";
import { clearConnections } from "./connectionsSlice";
import { clearNotifications } from "./notificationsSlice";
import { clearUnread } from "./unreadSlice";
import { clearHidden } from "./safetySlice";
import { clearSuspended } from "./suspendedSlice";

let sessionEndCount = 0;
export const getSessionEndCount = () => sessionEndCount;

// wipe everything belonging to the signed in user
export const clearSession = (dispatch) => {
    sessionEndCount += 1;
    dispatch(removeUser());
    dispatch(removeFeed());
    dispatch(clearRequests());
    dispatch(clearConnections());
    dispatch(clearNotifications());
    dispatch(clearUnread());
    dispatch(clearHidden());
    dispatch(clearSuspended());
};
