import { createSlice } from "@reduxjs/toolkit";

// people blocked or removed since the page was loaded: {userId: true}. The server leaves them
// out, but an answer to an earlier request may still hold them
const safetySlice = createSlice({
    name: "hidden",
    initialState: {},
    reducers: {
        hideUser: (state, action) => {
            state[action.payload] = true;
        },
        unhideUser: (state, action) => {
            delete state[action.payload];
        },
        clearHidden: () => ({}),
    }
});

export const { hideUser, unhideUser, clearHidden } = safetySlice.actions;
export default safetySlice.reducer;
