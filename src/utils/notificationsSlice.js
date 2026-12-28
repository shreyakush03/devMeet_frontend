import { createSlice } from "@reduxjs/toolkit";
import { chatRead } from "./chatReads";

// what the bell shows: {data, total}, or null until fetched
const notificationsSlice = createSlice({
    name: "notifications",
    initialState: null,
    reducers: {
        setNotifications: (state, action) => action.payload,
        // by the id of the sprint or request it is about, and the kinds: one sprint can have two
        removeNotification: (state, action) => {
            const { _id, types } = action.payload;
            const data = state?.data.filter((item) => item._id !== _id || !types.includes(item.type));
            if (!data || data.length === state.data.length) return state;
            return { data, total: state.total - (state.data.length - data.length) };
        },
        clearNotifications: () => null,
    },
    extraReducers: (builder) => {
        // one notification per conversation, with the sender's id
        builder.addCase(chatRead, (state, action) => {
            const data = state?.data.filter((item) => item.type !== "message" || item._id !== action.payload);
            if (!data || data.length === state.data.length) return state;
            return { data, total: state.total - 1 };
        });
    }
});

export const { setNotifications, removeNotification, clearNotifications } = notificationsSlice.actions;
export default notificationsSlice.reducer;
