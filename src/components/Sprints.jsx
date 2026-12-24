import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Avatar from "./Avatar";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { SPRINT_REQUEST, formatDate, partnerName, timeLeft } from "../utils/sprints";

const SECTIONS = [
    { title: "Invitations to answer", has: (s) => s.status === "invited" && !s.isInviter },
    { title: "Active", has: (s) => s.status === "active" },
    { title: "Sent invitations", has: (s) => s.status === "invited" && s.isInviter },
    { title: "Past", has: (s) => !["invited", "active"].includes(s.status) },
];

const fetchPage = async (before) => {
    // a large page, so that open sprints are unlikely to be left for "Load more"
    const res = await axios.get(BASE_URL + "/sprints", { ...SPRINT_REQUEST, params: { before, limit: 50 } });
    if (!Array.isArray(res.data?.data)) throw new Error("Unexpected response from server");
    return res.data;
}

const SprintItem = ({ sprint }) => {
    const done = sprint.tasks.filter((task) => task.done).length;
    let detail = `${sprint.durationDays} days`;
    if (sprint.status === "active") detail = `${timeLeft(sprint.endsAt)} · ${done} of ${sprint.tasks.length} tasks done`;
    else if (sprint.finishedAt) detail = formatDate(sprint.finishedAt);

    return (
        <li>
            <Link to={`/sprints/${sprint._id}`} className="card bg-base-200 shadow-sm hover:bg-base-300">
                <div className="card-body p-4 flex-row items-center gap-4">
                    <Avatar user={sprint.partner || {}} />
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold break-words">{sprint.goal}</h3>
                        <p className="text-sm opacity-70 break-words">With {partnerName(sprint)}</p>
                        <p className="text-sm">{detail}</p>
                        <span className={`badge badge-soft mt-1 ${sprint.status === "shipped" ? "badge-success" : ""}`}>{sprint.status}</span>
                    </div>
                </div>
            </Link>
        </li>
    )
}

const Sprints = () => {
    const [sprints, setSprints] = useState(null);
    const [nextCursor, setNextCursor] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let ignore = false;
        fetchPage()
            .then((page) => {
                if (ignore) return;
                setSprints(page.data);
                setNextCursor(page.nextCursor);
            })
            .catch((err) => { if (!ignore) setError(getErrorMessage(err)); });
        return () => { ignore = true; };
    }, [attempt]);

    const retry = () => {
        setError("");
        setAttempt((n) => n + 1);
    }

    const loadMore = async () => {
        setLoadingMore(true);
        setError("");
        try {
            const page = await fetchPage(nextCursor);
            setSprints((shown) => [...shown, ...page.data]);
            setNextCursor(page.nextCursor);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoadingMore(false);
        }
    }

    if (!sprints) return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />;

    return (
        <div className="w-full max-w-2xl mx-auto my-10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h1 className="text-2xl font-bold">Sprints</h1>
                {sprints.length > 0 && <Link to="/sprints/new" className="btn btn-primary">New sprint</Link>}
            </div>
            {sprints.length === 0 && (
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body items-center text-center gap-4">
                        <h2 className="card-title">No sprints yet</h2>
                        <p>Pick a connection, agree on a small goal and ship it together.</p>
                        <Link to="/connections" className="btn btn-primary">Choose a connection</Link>
                    </div>
                </div>
            )}
            {SECTIONS.map(({ title, has }) => {
                const rows = sprints.filter(has);
                if (!rows.length) return null;
                return (
                    <section key={title} className="mb-6">
                        <h2 className="text-lg font-semibold mb-2">{title}</h2>
                        <ul className="flex flex-col gap-3">
                            {rows.map((sprint) => <SprintItem key={sprint._id} sprint={sprint} />)}
                        </ul>
                    </section>
                )
            })}
            {error && <p role="alert" className="text-error text-sm text-center mt-4">{error}</p>}
            {nextCursor && (
                <div className="flex justify-center mt-6">
                    <button type="button" className="btn btn-outline" disabled={loadingMore} onClick={loadMore}>
                        {loadingMore ? "Loading..." : "Load more"}
                    </button>
                </div>
            )}
        </div>
    )
}

export default Sprints
