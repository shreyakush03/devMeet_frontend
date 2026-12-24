import { createSlice } from "@reduxjs/toolkit";

// sprint invitations waiting for an answer: {data, total}, or null until fetched
const invitationsSlice = createSlice({
    name: "invitations",
    initialState: null,
    reducers: {
        setInvitations: (state, action) => action.payload,
        removeInvitation: (state, action) => {
            const data = state?.data.filter((sprint) => sprint._id !== action.payload);
            if (!data || data.length === state.data.length) return state;
            return { data, total: state.total - 1 };
        },
        clearInvitations: () => null,
    }
});

export const { setInvitations, removeInvitation, clearInvitations } = invitationsSlice.actions;
export default invitationsSlice.reducer;
