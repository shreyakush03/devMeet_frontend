import { createSlice } from "@reduxjs/toolkit";
import { chatRead } from "./chatReads";

// unread messages per connection: {userId: count}, or null until fetched
const unreadSlice = createSlice({
    name: "unread",
    initialState: null,
    reducers: {
        setUnread: (state, action) => action.payload,
        clearUnread: () => null,
    },
    extraReducers: (builder) => {
        builder.addCase(chatRead, (state, action) => {
            if (state) delete state[action.payload];
        });
    }
});

export const { setUnread, clearUnread } = unreadSlice.actions;
export default unreadSlice.reducer;
