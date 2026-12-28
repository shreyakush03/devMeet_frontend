import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { addFeed, removeFeed, restoreUserToFeed } from "../utils/feedSlice";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { getSessionEndCount } from "../utils/clearSession";
import { focusAfterRemoval } from "../utils/safety";
import { useLoad } from "../utils/useLoad";
import { FILTER_NAMES, readFilters, toFilterQuery } from "../utils/feedFilters";
import FeedFilters from "./FeedFilters";
import FeedDeck from "./FeedDeck";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import SkillsHint from "./SkillsHint";

const UNDO_MS = 5 * 60 * 1000; // same as the server

// the cards for one set of filters. Keyed by it, so that errors and the deck start afresh.
const Results = ({ filterKey, onClear, ...deck }) => {
  const feed = useSelector((store) => store.feed)
  const dispatch = useDispatch();
  // users fetched with other filters are never shown
  const users = feed?.key === filterKey ? feed.users : null;
  const action = useCallback((list) => addFeed({ key: filterKey, users: list }), [filterKey]);
  // always page 1: the server already leaves out users we have acted on
  const { error, retry } = useLoad(`/feed?page=1&limit=10${filterKey && `&${filterKey}`}`, action, users === null);

  // without a card, undo sits on its own
  const undo = deck.undo && <div className="flex justify-center">{deck.undo}</div>;
  if (!users) {
    if (!error) return <>{undo}<Spinner /></>;
    return (
      <ErrorState message={error} onRetry={retry}>
        {deck.undo}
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
          {undo}
        </div>
      </div>
    )
  }
  return <FeedDeck users={users} {...deck} />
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
    const timer = setTimeout(() => setNotice(null), notice.error ? 5000 : 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const [last, setLast] = useState(null) // the decision that can be undone
  const [deciding, setDeciding] = useState(false)
  const [undoing, setUndoing] = useState(false)
  const busy = useRef(false); // a swipe or an undo is being sent
  const currentKey = useRef(filterKey);
  currentKey.current = filterKey;
  const lastHidden = useSelector((store) => Boolean(last && store.hidden[last.user._id]))

  // other filters, or blocked since
  if (last && (last.filterKey !== filterKey || lastHidden)) setLast(null);

  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setLast(null), last.at + UNDO_MS - Date.now());
    return () => clearTimeout(timer);
  }, [last]);

  const undoLast = async () => {
    if (busy.current) return;
    busy.current = true;
    setUndoing(true);
    setNotice(null);
    const decision = last;
    const sessionEnds = getSessionEndCount();
    const finish = () => {
      setLast((current) => (current === decision ? null : current));
      focusAfterRemoval();
    };
    try {
      await axios.post(BASE_URL + "/request/undo", { userId: decision.user._id }, { withCredentials: true, timeout: 30000 });
      if (sessionEnds !== getSessionEndCount()) return;
      // filters changed meanwhile: the next fetch brings the person back anyway
      if (currentKey.current === decision.filterKey) dispatch(restoreUserToFeed({ key: decision.filterKey, user: decision.user }));
      finish();
    } catch (err) {
      setNotice({ text: getErrorMessage(err), error: true });
      if (err?.response?.status === 404) finish();
    } finally {
      busy.current = false;
      setUndoing(false);
    }
  };

  const handleDecided = (status, user) => {
    setLast({ user, filterKey, at: Date.now() });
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

  const undo = last && (
    // aria-disabled, because a disabled button would lose keyboard focus
    <button
      type="button"
      className="btn btn-sm rounded-full border-0 bg-black/60 text-white hover:bg-black/80 aria-disabled:opacity-40"
      aria-label={`Undo your choice on ${last.user.firstName}`}
      aria-disabled={deciding || undoing}
      onClick={undoLast}>
      <span aria-hidden="true">{"\u21A9\uFE0E"}</span> Undo
    </button>
  );

  return (
    // clip: a card leaving the screen must not add a scrollbar
    <div className="grow flex flex-col -mx-4 px-4 pb-2 overflow-x-clip">
      <FeedFilters filters={filters} onApply={applyFilters} />
      <SkillsHint />
      <Results
        key={filterKey}
        filterKey={filterKey}
        onDecided={handleDecided}
        onPending={setDeciding}
        busy={busy}
        undoing={undoing}
        undo={undo}
        onClear={() => applyFilters({})} />
      <div role="status" className="toast toast-top toast-center z-10">
        {notice && <div className={`alert ${notice.error ? "alert-error" : "alert-success"}`}>{notice.text}</div>}
      </div>
    </div>
  )
}
export default DeveloperFeed
