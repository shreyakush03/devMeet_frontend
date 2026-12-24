import { createSlice } from "@reduxjs/toolkit";

const requestsSlice = createSlice({
    name: "requests",
    initialState: null,
    reducers: {
        addRequests: (state, action) => action.payload,
        removeRequest: (state, action) =>
            state && state.filter((request) => request._id !== action.payload),
        clearRequests: () => null,
    }
});

export const { addRequests, removeRequest, clearRequests } = requestsSlice.actions;
export default requestsSlice.reducer;
