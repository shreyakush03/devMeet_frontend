import { useDispatch, useSelector } from "react-redux";
import { addFeed, removeFeed } from "../utils/feedSlice";
import { useLoad } from "../utils/useLoad";
import UserCard from "./UserCard";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";

const Feed = () => {
  const feed = useSelector((store) => store.feed)
  const dispatch = useDispatch();
  // always page 1: the server already leaves out users we have acted on
  const { error, retry } = useLoad("/feed?page=1&limit=10", addFeed, feed === null);

  if (!feed) {
    return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />;
  }

  if (feed.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 my-20 text-center">
        <p className="text-lg">No more developers to show right now.</p>
        <button className="btn btn-outline" onClick={() => dispatch(removeFeed())}>Check again</button>
      </div>
    )
  }

  return (
    <div className="flex justify-center my-10">
      <UserCard key={feed[0]._id} user={feed[0]} />
    </div>
  )
}
export default Feed
