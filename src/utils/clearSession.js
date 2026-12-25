import { removeUser } from "./userSlice";
import { removeFeed } from "./feedSlice";
import { clearRequests } from "./requestsSlice";
import { clearConnections } from "./connectionsSlice";
import { clearNotifications } from "./notificationsSlice";
import { clearUnread } from "./unreadSlice";

// wipe everything belonging to the signed in user
export const clearSession = (dispatch) => {
    dispatch(removeUser());
    dispatch(removeFeed());
    dispatch(clearRequests());
    dispatch(clearConnections());
    dispatch(clearNotifications());
    dispatch(clearUnread());
};
