import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { addFeed, removeFeed } from "../utils/feedSlice";
import { useLoad } from "../utils/useLoad";
import FeedDeck from "./FeedDeck";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";

const DeveloperFeed = () => {
  const feed = useSelector((store) => store.feed)
  const dispatch = useDispatch();
  const [notice, setNotice] = useState(null)
  // always page 1: the server already leaves out users we have acted on
  const { error, retry } = useLoad("/feed?page=1&limit=10", addFeed, feed === null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleDecided = (status, user) => {
    // a new object each time, so that the timer restarts
    setNotice(status === "interested" ? { text: `Request sent to ${user.firstName}` } : null);
  }

  const renderFeed = () => {
    if (!feed) {
      return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />;
    }
    if (feed.length === 0) {
      return (
        <div className="card bg-base-200 w-full max-w-96 mx-auto shadow-sm">
          <div className="card-body items-center text-center gap-4">
            <h2 className="card-title">You're all caught up</h2>
            <p>No more developers to show right now. New ones appear here as they join.</p>
            <button className="btn btn-primary" onClick={() => dispatch(removeFeed())}>Check again</button>
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/requests" className="btn btn-ghost btn-sm">View requests</Link>
              <Link to="/connections" className="btn btn-ghost btn-sm">View connections</Link>
            </div>
          </div>
        </div>
      )
    }
    return <FeedDeck users={feed} onDecided={handleDecided} />
  }

  return (
    // clip: a card leaving the screen must not add a scrollbar
    <div className="-mx-4 px-4 pb-8 overflow-x-clip">
      {renderFeed()}
      <div role="status" className="toast toast-top toast-center z-10">
        {notice && <div className="alert alert-success">{notice.text}</div>}
      </div>
    </div>
  )
}
export default DeveloperFeed
