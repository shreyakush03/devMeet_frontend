import { removeUser } from "./userSlice";
import { removeFeed } from "./feedSlice";
import { clearRequests } from "./requestsSlice";
import { clearConnections } from "./connectionsSlice";
import { clearInvitations } from "./invitationsSlice";

// wipe everything belonging to the signed in user
export const clearSession = (dispatch) => {
    dispatch(removeUser());
    dispatch(removeFeed());
    dispatch(clearRequests());
    dispatch(clearConnections());
    dispatch(clearInvitations());
};
