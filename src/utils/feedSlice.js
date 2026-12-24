import { createSlice } from "@reduxjs/toolkit";

// null means "needs fetching", [] means the server has no more users
const FeedSlice = createSlice({
    name:"feed",
    initialState:null,
    reducers:{
        addFeed:(state,action)=>{
            return action.payload;
        },
        removeUserFromFeed: (state, action) => {
            if (!state) return state;
            const remaining = state.filter((user) => user._id !== action.payload);
            // swiped through the local list: go back to null so page 1 is fetched again
            return remaining.length ? remaining : null;
        },
        removeFeed: () => null,
    }
});
export const{addFeed, removeUserFromFeed, removeFeed}= FeedSlice.actions;
export default FeedSlice.reducer;
