import { createSlice } from "@reduxjs/toolkit";

// why the session ended, when the account was suspended, for the login page to say
const suspendedSlice = createSlice({
    name: "suspended",
    initialState: null,
    reducers: {
        markSuspended: (state, action) => action.payload,
        clearSuspended: () => null,
    },
});

export const { markSuspended, clearSuspended } = suspendedSlice.actions;

export default suspendedSlice.reducer;
