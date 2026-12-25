import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useParams } from "react-router-dom";
import axios from "axios";
import Avatar from "./Avatar";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { removeNotification } from "../utils/notificationsSlice";
import { SPRINT_REQUEST, formatDate, partnerName, timeLeft } from "../utils/sprints";

const MAX_CHECK_IN = 500;

// Loads a sprint, and again whenever the window regains focus, so that the
// partner's changes show up. `act` runs one change at a time
const useSprint = (id) => {
    const [sprint, setSprint] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [actionError, setActionError] = useState("");
    const [pending, setPending] = useState(false);
    const busy = useRef(false); // state would be too late to stop a fast double press
    const latest = useRef(0); // only the newest request may update the page
    const alive = useRef(true);

    const load = useCallback(async () => {
        const request = ++latest.current;
        try {
            const res = await axios.get(`${BASE_URL}/sprints/${encodeURIComponent(id)}`, SPRINT_REQUEST);
            if (!alive.current || request !== latest.current) return;
            if (!res.data?.data?._id) throw new Error("Unexpected response from server");
            setSprint(res.data.data);
            setLoadError("");
        } catch (err) {
            if (alive.current && request === latest.current) setLoadError(getErrorMessage(err));
        }
    }, [id]);

    useEffect(() => {
        alive.current = true;
        const onFocus = () => { if (!busy.current) load(); };
        load();
        window.addEventListener("focus", onFocus);
        return () => {
            alive.current = false;
            window.removeEventListener("focus", onFocus);
        };
    }, [load]);

    // resolves to whether it worked
    const act = async (method, path, data = {}) => {
        if (busy.current) return false;
        busy.current = true;
        latest.current++; // a load already on its way would be out of date
        setPending(true);
        setActionError("");
        try {
            const res = await axios({ ...SPRINT_REQUEST, method, data, url: `${BASE_URL}/sprints/${sprint._id}${path}` });
            if (!alive.current) return false;
            setSprint(res.data.data);
            return true;
        } catch (err) {
            if (!alive.current) return false;
            setActionError(getErrorMessage(err));
            load(); // the sprint may have changed under us
            return false;
        } finally {
            busy.current = false;
            if (alive.current) setPending(false);
        }
    }

    const retry = () => {
        setLoadError("");
        load();
    }

    return { sprint, loadError, actionError, pending, act, retry };
}

const ResultLink = ({ url }) => url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="link link-primary break-all">View the result</a>
) : null

const Outcome = ({ sprint }) => {
    const name = partnerName(sprint);
    const ended = sprint.finishedAt ? ` on ${formatDate(sprint.finishedAt)}` : "";
    if (sprint.status === "shipped") {
        return (
            <div role="status" className="alert alert-success">
                <span>Shipped! You and {name} finished this sprint{ended}.</span>
            </div>
        )
    }
    const text = {
        declined: sprint.isInviter ? `${name} declined this invitation.` : "You declined this invitation.",
        cancelled: "This invitation was cancelled.",
        left: `${sprint.leftByMe ? "You" : name} left this sprint${ended}.`,
        expired: `This sprint expired${ended} without being confirmed by both of you.`,
    }[sprint.status];
    return text ? <p role="status" className="alert">{text}</p> : null;
}

const Invitation = ({ sprint, pending, act }) => (
    <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-5">
            <p>
                {sprint.isInviter
                    ? `Waiting for ${partnerName(sprint)} to answer.`
                    : `${partnerName(sprint)} invited you. The ${sprint.durationDays} days start when you accept.`}
            </p>
            <div className="card-actions justify-end">
                {sprint.isInviter ? (
                    <button type="button" className="btn btn-outline" disabled={pending} onClick={() => act("post", "/cancel")}>Cancel invitation</button>
                ) : (
                    <>
                        <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => act("post", "/decline")}>Decline</button>
                        <button type="button" className="btn btn-primary" disabled={pending} onClick={() => act("post", "/accept")}>Accept</button>
                    </>
                )}
            </div>
        </div>
    </div>
)

const Tasks = ({ sprint, pending, act }) => {
    const mine = sprint.tasks.filter((task) => task.isMine);
    const theirs = sprint.tasks.filter((task) => !task.isMine);
    const done = sprint.tasks.filter((task) => task.done).length;

    return (
        <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-5">
                <p className="text-sm">{done} of {sprint.tasks.length} tasks done</p>
                <progress className="progress progress-primary w-full" value={done} max={sprint.tasks.length} aria-label="Tasks done" />
                <h2 className="font-semibold mt-2">Your tasks</h2>
                <ul className="flex flex-col gap-2">
                    {mine.map((task) => (
                        <li key={task._id}>
                            <label className="flex items-start gap-3">
                                {/* not disabled while saving, which would drop keyboard focus */}
                                <input
                                    type="checkbox"
                                    className="checkbox checkbox-primary checkbox-sm shrink-0"
                                    checked={task.done}
                                    disabled={sprint.status !== "active"}
                                    aria-disabled={pending}
                                    onChange={(e) => act("patch", `/tasks/${task._id}`, { done: e.target.checked })} />
                                <span className="min-w-0 break-words">{task.text}</span>
                            </label>
                        </li>
                    ))}
                </ul>
                <h2 className="font-semibold mt-2 break-words">{partnerName(sprint)}'s tasks</h2>
                <ul className="flex flex-col gap-2">
                    {theirs.map((task) => (
                        <li key={task._id} className="flex items-start gap-3">
                            <span className="w-5 text-center shrink-0" aria-hidden="true">{task.done ? "✓" : "○"}</span>
                            <span className="min-w-0 break-words">
                                {task.text}<span className="sr-only">{task.done ? " (done)" : " (not done)"}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    )
}

const CheckIns = ({ sprint, pending, act }) => {
    const [text, setText] = useState("");
    // one a day, and the server's days are UTC
    const today = new Date().toISOString().slice(0, 10);
    const doneToday = sprint.checkIns.some((checkIn) => checkIn.isMine && checkIn.createdAt.slice(0, 10) === today);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        if (await act("post", "/check-ins", { text: text.trim() })) setText("");
    }

    return (
        <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-5">
                <h2 className="card-title">Check-ins</h2>
                {sprint.status === "active" && (doneToday ? (
                    <p className="text-sm opacity-70">You've checked in today. The next one opens at midnight UTC.</p>
                ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col items-end gap-2">
                        <textarea className="textarea w-full" rows={3} required maxLength={MAX_CHECK_IN} aria-label="Today's check-in" placeholder="What did you get done today?" value={text} onChange={(e) => setText(e.target.value)} />
                        <button type="submit" className="btn btn-sm btn-primary" disabled={pending || !text.trim()}>Check in</button>
                    </form>
                ))}
                {sprint.checkIns.length === 0 ? (
                    <p className="text-sm opacity-70">No check-ins yet.</p>
                ) : (
                    <ul className="flex flex-col gap-3">
                        {[...sprint.checkIns].reverse().map((checkIn) => (
                            <li key={checkIn._id}>
                                <p className="text-sm opacity-70 break-words">
                                    {checkIn.isMine ? "You" : partnerName(sprint)} · {formatDate(checkIn.createdAt)}
                                </p>
                                <p className="break-words whitespace-pre-line">{checkIn.text}</p>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    )
}

const Ship = ({ sprint, pending, act }) => {
    // null until typed in, so that an untouched field can't overwrite the partner's link
    const [link, setLink] = useState(null);
    const allDone = sprint.tasks.every((task) => task.done);
    const name = partnerName(sprint);

    const handleSubmit = (e) => {
        e.preventDefault();
        const resultUrl = link?.trim();
        act("post", "/ship", resultUrl ? { resultUrl } : {});
    }

    return (
        <form onSubmit={handleSubmit} className="card bg-base-200 shadow-sm">
            <div className="card-body p-5">
                <h2 className="card-title">Ship it</h2>
                <ul className="text-sm break-words">
                    <li>You: {sprint.confirmedByMe ? "confirmed" : "not confirmed yet"}</li>
                    <li>{name}: {sprint.confirmedByPartner ? "confirmed" : "not confirmed yet"}</li>
                </ul>
                <ResultLink url={sprint.resultUrl} />
                {sprint.confirmedByMe ? (
                    <p className="text-sm opacity-70 break-words">Waiting for {name} to confirm.</p>
                ) : (
                    <>
                        <label className="fieldset">
                            <span className="fieldset-legend">Result link (optional)</span>
                            <input type="url" className="input w-full" pattern="https?://.+" title="A full http:// or https:// address" maxLength={500} placeholder="https://" value={link ?? sprint.resultUrl ?? ""} onChange={(e) => setLink(e.target.value)} />
                        </label>
                        {!allDone && <p id="ship-hint" className="text-sm opacity-70">Finish every task to confirm.</p>}
                        <div className="card-actions justify-end">
                            <button type="submit" className="btn btn-primary" disabled={pending || !allDone} aria-describedby={allDone ? undefined : "ship-hint"}>Confirm it shipped</button>
                        </div>
                    </>
                )}
            </div>
        </form>
    )
}

const Leave = ({ sprint, pending, act }) => {
    const [confirming, setConfirming] = useState(false);

    if (!confirming) {
        return <button type="button" className="btn btn-ghost btn-sm self-end" onClick={() => setConfirming(true)}>Leave sprint</button>;
    }
    return (
        <div className="alert alert-warning flex flex-col items-stretch">
            <p className="break-words">Leaving ends the sprint for both of you. It counts on your track record as not shipped, but not on {partnerName(sprint)}'s.</p>
            <div className="flex flex-wrap justify-end gap-2">
                <button type="button" className="btn btn-sm" autoFocus disabled={pending} onClick={() => setConfirming(false)}>Stay</button>
                <button type="button" className="btn btn-sm btn-error" disabled={pending} onClick={() => act("post", "/leave")}>Yes, leave</button>
            </div>
        </div>
    )
}

const SprintView = ({ id }) => {
    const { sprint, loadError, actionError, pending, act, retry } = useSprint(id);
    const dispatch = useDispatch();
    const status = sprint?.status;

    const hasUnseenAnswer = sprint?.hasUnseenAnswer;

    // drop the notification about this sprint once it is answered or its answer is seen
    useEffect(() => {
        if (!status || status === "invited") return;
        if (!hasUnseenAnswer) {
            dispatch(removeNotification(id));
            return;
        }
        axios.post(`${BASE_URL}/sprints/${id}/seen`, {}, SPRINT_REQUEST)
            .then(() => dispatch(removeNotification(id)))
            .catch(() => {}); // it stays in the bell and is tried again on the next visit
    }, [id, status, hasUnseenAnswer, dispatch]);

    const back = <Link to="/sprints" className="link text-sm self-start">All sprints</Link>;

    if (!sprint) {
        if (!loadError) return <Spinner />;
        return (
            <div className="flex flex-col items-center">
                <ErrorState message={loadError} onRetry={retry} />
                <Link to="/sprints" className="link">All sprints</Link>
            </div>
        )
    }

    const active = sprint.status === "active";
    const props = { sprint, pending, act };

    return (
        <div className="w-full max-w-2xl mx-auto my-10 flex flex-col gap-4">
            {back}
            <header className="flex items-start gap-4">
                <Avatar user={sprint.partner || {}} />
                <div className="flex-1 min-w-0">
                    <h1 className="text-2xl font-bold break-words">{sprint.goal}</h1>
                    <p className="opacity-70 break-words">With {partnerName(sprint)} · {sprint.durationDays} days</p>
                    <span className={`badge badge-soft mt-1 ${sprint.status === "shipped" ? "badge-success" : ""}`}>{sprint.status}</span>
                    {active && <p className="font-semibold mt-1">{timeLeft(sprint.endsAt)}</p>}
                </div>
            </header>
            {(actionError || loadError) && <p role="alert" className="text-error text-sm break-words">{actionError || loadError}</p>}
            <Outcome sprint={sprint} />
            {!active && <ResultLink url={sprint.resultUrl} />}
            {sprint.status === "invited" && <Invitation {...props} />}
            <Tasks {...props} />
            {sprint.startsAt && <CheckIns {...props} />}
            {active && <Ship {...props} />}
            {active && <Leave {...props} />}
        </div>
    )
}

const SprintDetail = () => {
    const { id } = useParams();
    const { key } = useLocation();
    // a fresh view for each visit, also when a notification links to the page already open
    return <SprintView key={key} id={id} />;
}

export default SprintDetail
