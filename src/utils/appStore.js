import { combineReducers, configureStore } from "@reduxjs/toolkit";
import axios from "axios";
import { clearSession } from "./clearSession";
import userReducer from "./userSlice";
import feedReducer from "./feedSlice"
import requestsReducer from "./requestsSlice";
import connectionsReducer from "./connectionsSlice";
import notificationsReducer from "./notificationsSlice";
import unreadReducer from "./unreadSlice";
import hiddenReducer from "./safetySlice";
import { pruneHidden } from "./pruneHidden";

const reducer = combineReducers({
    user: userReducer,
    feed: feedReducer,
    requests: requestsReducer,
    connections: connectionsReducer,
    notifications: notificationsReducer,
    unread: unreadReducer,
    hidden: hiddenReducer,
});

const appStore = configureStore({
    reducer: (state, action) => pruneHidden(reducer(state, action), action),
})

// Session expiry: a 401 while signed in clears everything and Body's guard redirects to /login.
// With no user (the first /profile/view) there is nothing to clear.
axios.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401 && appStore.getState().user) {
        clearSession(appStore.dispatch);
    }
    return Promise.reject(error);
});

export default appStore;
