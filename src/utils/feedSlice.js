import { createSlice } from "@reduxjs/toolkit";

// null means "needs fetching". Otherwise {key, users}, where key is the filter query the users
// were fetched with and an empty list means the server has no more of them
const FeedSlice = createSlice({
    name:"feed",
    initialState:null,
    reducers:{
        addFeed:(state,action)=>{
            return action.payload;
        },
        removeUserFromFeed: (state, action) => {
            // the list may have changed (new filters) while the request was being sent
            if (!state?.users.some((user) => user._id === action.payload)) return state;
            const remaining = state.users.filter((user) => user._id !== action.payload);
            // swiped through the local list: go back to null so page 1 is fetched again
            return remaining.length ? { ...state, users: remaining } : null;
        },
        // an undone swipe: back on top, unless the deck is now for other filters
        restoreUserToFeed: (state, action) => {
            const { key, user } = action.payload;
            if (state && state.key !== key) return state;
            const others = state?.users.filter((other) => other._id !== user._id) || [];
            return { key, users: [user, ...others] };
        },
        removeFeed: () => null,
    }
});
export const{addFeed, removeUserFromFeed, restoreUserToFeed, removeFeed}= FeedSlice.actions;
export default FeedSlice.reducer;
