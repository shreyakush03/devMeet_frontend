import { createSlice } from "@reduxjs/toolkit";

// what the bell shows: {data, total}, or null until fetched
const notificationsSlice = createSlice({
    name: "notifications",
    initialState: null,
    reducers: {
        setNotifications: (state, action) => action.payload,
        // by the id of the sprint or request it is about
        removeNotification: (state, action) => {
            const data = state?.data.filter((item) => item._id !== action.payload);
            if (!data || data.length === state.data.length) return state;
            return { data, total: state.total - 1 };
        },
        clearNotifications: () => null,
    }
});

export const { setNotifications, removeNotification, clearNotifications } = notificationsSlice.actions;
export default notificationsSlice.reducer;
