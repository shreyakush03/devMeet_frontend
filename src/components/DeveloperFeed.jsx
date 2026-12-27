import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { addFeed, removeFeed } from "../utils/feedSlice";
import { useLoad } from "../utils/useLoad";
import { FILTER_NAMES, readFilters, toFilterQuery } from "../utils/feedFilters";
import FeedFilters from "./FeedFilters";
import FeedDeck from "./FeedDeck";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import SkillsHint from "./SkillsHint";

// the cards for one set of filters. Keyed by it, so that errors and the deck start afresh.
const Results = ({ filterKey, onDecided, onClear }) => {
  const feed = useSelector((store) => store.feed)
  const dispatch = useDispatch();
  // users fetched with other filters are never shown
  const users = feed?.key === filterKey ? feed.users : null;
  const action = useCallback((list) => addFeed({ key: filterKey, users: list }), [filterKey]);
  // always page 1: the server already leaves out users we have acted on
  const { error, retry } = useLoad(`/feed?page=1&limit=10${filterKey && `&${filterKey}`}`, action, users === null);

  if (!users) {
    if (!error) return <Spinner />;
    return (
      <ErrorState message={error} onRetry={retry}>
        {filterKey && <button type="button" className="btn btn-ghost" onClick={onClear}>Clear filters</button>}
      </ErrorState>
    )
  }
  if (users.length === 0) {
    return (
      <div className="card bg-base-200 w-full max-w-96 mx-auto shadow-sm">
        <div className="card-body items-center text-center gap-4">
          {filterKey ? (
            <>
              <h2 className="card-title">No developers match your filters</h2>
              <button type="button" className="btn btn-primary" onClick={onClear}>Clear filters</button>
            </>
          ) : (
            <>
              <h2 className="card-title">You're all caught up</h2>
              <p>No more developers to show right now. New ones appear here as they join.</p>
              <button className="btn btn-primary" onClick={() => dispatch(removeFeed())}>Check again</button>
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/requests" className="btn btn-ghost btn-sm">View requests</Link>
                <Link to="/connections" className="btn btn-ghost btn-sm">View connections</Link>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }
  return <FeedDeck users={users} onDecided={onDecided} />
}

const DeveloperFeed = () => {
  const feed = useSelector((store) => store.feed)
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const [notice, setNotice] = useState(null)
  const filters = readFilters(searchParams);
  const filterKey = toFilterQuery(filters);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleDecided = (status, user) => {
    // a new object each time, so that the timer restarts
    setNotice(status === "interested" ? { text: `Request sent to ${user.firstName}` } : null);
  }

  const applyFilters = (next) => {
    const query = toFilterQuery(next);
    if (query === filterKey) {
      // searching again after finding nobody asks the server again
      if (feed?.key === query && feed.users.length === 0) dispatch(removeFeed());
      return;
    }
    const params = new URLSearchParams(searchParams);
    FILTER_NAMES.forEach((name) => params.delete(name));
    new URLSearchParams(query).forEach((value, name) => params.set(name, value));
    setSearchParams(params);
  }

  return (
    // clip: a card leaving the screen must not add a scrollbar
    <div className="grow flex flex-col -mx-4 px-4 pb-2 overflow-x-clip">
      <FeedFilters filters={filters} onApply={applyFilters} />
      <SkillsHint />
      <Results key={filterKey} filterKey={filterKey} onDecided={handleDecided} onClear={() => applyFilters({})} />
      <div role="status" className="toast toast-top toast-center z-10">
        {notice && <div className="alert alert-success">{notice.text}</div>}
      </div>
    </div>
  )
}
export default DeveloperFeed
