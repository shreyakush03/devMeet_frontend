import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import Avatar from "./Avatar";
import SprintRecord from "./SprintRecord";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { addConnections } from "../utils/connectionsSlice";
import { useLoad } from "../utils/useLoad";
import { SPRINT_REQUEST } from "../utils/sprints";
import { SPRINT_IDEAS } from "../utils/sprintIdeas";

// the same limits as the server's
const DURATIONS = [3, 7, 14];
const MIN_TASKS = 2;
const MAX_TASKS = 10;
const MAX_GOAL = 120;
const MAX_TASK = 200;

const getFormError = (partner, goal, tasks) => {
    if (!partner) return "Choose one of your connections";
    if (!goal.trim()) return "Describe the goal";
    if (goal.trim().length > MAX_GOAL) return `The goal can be up to ${MAX_GOAL} characters`;
    if (tasks.some((task) => !task.text.trim())) return "Fill in or remove the empty tasks";
    if (tasks.some((task) => task.text.trim().length > MAX_TASK)) return `A task can be up to ${MAX_TASK} characters`;
    if (!["me", "partner"].every((who) => tasks.some((task) => task.assignee === who))) {
        return "Each of you needs at least one task";
    }
    return "";
}

const SprintInviteForm = ({ users }) => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const requested = searchParams.get("with");
    const [partnerId, setPartnerId] = useState(requested || "");
    const [goal, setGoal] = useState("");
    const [durationDays, setDurationDays] = useState(7);
    const [tasks, setTasks] = useState([{ key: 0, text: "", assignee: "me" }, { key: 1, text: "", assignee: "partner" }]);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const nextKey = useRef(2);
    const [ideaIndex, setIdeaIndex] = useState("");
    const [confirmIdea, setConfirmIdea] = useState(false);
    const filled = useRef(""); // the text the last idea filled in: replacing it loses nothing
    const busy = useRef(false); // state would be too late to stop a fast double press
    const alive = useRef(true);

    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; };
    }, []);

    const partner = users.find((user) => user._id === partnerId);
    const fromLink = users.some((user) => user._id === requested);
    const partnerLabel = partner?.firstName || "Partner";

    const changeTask = (key, change) => setTasks((all) => all.map((task) => task.key === key ? { ...task, ...change } : task));
    const addTask = () => setTasks((all) => [...all, { key: nextKey.current++, text: "", assignee: "me" }]);
    const removeTask = (key) => setTasks((all) => all.filter((task) => task.key !== key));

    const textOf = (goal, tasks) => JSON.stringify([goal.trim(), ...tasks.map((task) => task.text.trim()).filter(Boolean)]);

    const applyIdea = (index) => {
        const idea = SPRINT_IDEAS[index];
        const filledTasks = [["me", idea.mine], ["partner", idea.theirs]]
            .flatMap(([assignee, texts]) => texts.map((text) => ({ key: nextKey.current++, text, assignee })));
        setGoal(idea.goal);
        setDurationDays(idea.durationDays);
        setTasks(filledTasks);
        setError("");
        setConfirmIdea(false);
        filled.current = textOf(idea.goal, filledTasks);
    }

    const pickIdea = (index) => {
        setIdeaIndex(index);
        const current = textOf(goal, tasks);
        if (current === textOf("", []) || current === filled.current) applyIdea(index);
        else setConfirmIdea(true);
    }

    const keepText = () => {
        setIdeaIndex("");
        setConfirmIdea(false);
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (busy.current) return;
        const invalid = getFormError(partner, goal, tasks);
        setError(invalid);
        if (invalid) return;
        busy.current = true;
        setPending(true);
        try {
            const res = await axios.post(BASE_URL + "/sprints", {
                userId: partner._id,
                goal: goal.trim(),
                durationDays,
                tasks: tasks.map(({ text, assignee }) => ({ text: text.trim(), assignee })),
            }, SPRINT_REQUEST);
            if (alive.current) navigate(`/sprints/${res.data.data._id}`, { replace: true });
        } catch (err) {
            busy.current = false;
            if (!alive.current) return;
            setError(getErrorMessage(err));
            setPending(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="card bg-base-200 shadow-sm">
            <div className="card-body p-5">
                {fromLink ? (
                    <div className="flex items-center gap-3">
                        <Avatar user={partner || {}} />
                        <div className="min-w-0">
                            <p className="font-semibold break-all">With {partner?.firstName} {partner?.lastName}</p>
                            <SprintRecord record={partner?.sprintRecord} />
                        </div>
                    </div>
                ) : (
                    <label className="fieldset">
                        <span className="fieldset-legend">Partner</span>
                        <select className="select w-full" value={partner ? partnerId : ""} onChange={(e) => setPartnerId(e.target.value)}>
                            <option value="" disabled>Choose a connection</option>
                            {users.map((user) => (
                                <option key={user._id} value={user._id}>
                                    {[user.firstName, user.lastName].filter(Boolean).join(" ")}{user.username ? ` (@${user.username})` : ""}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <label className="fieldset">
                    <span className="fieldset-legend">Need an idea?</span>
                    <select className="select w-full" value={ideaIndex} onChange={(e) => pickIdea(Number(e.target.value))}>
                        <option value="" disabled>Pick a starter idea (optional)</option>
                        {SPRINT_IDEAS.map((idea, index) => <option key={idea.goal} value={index}>{idea.goal}</option>)}
                    </select>
                </label>
                {confirmIdea && (
                    <div role="alert" className="alert alert-warning flex flex-col items-stretch">
                        <p>Replace what you typed with this idea?</p>
                        <div className="flex flex-wrap justify-end gap-2">
                            <button type="button" className="btn btn-sm" onClick={keepText}>Keep mine</button>
                            <button type="button" className="btn btn-sm btn-neutral" onClick={() => applyIdea(ideaIndex)}>Replace</button>
                        </div>
                    </div>
                )}
                <label className="fieldset">
                    <span className="fieldset-legend">Goal</span>
                    <input type="text" className="input w-full" maxLength={MAX_GOAL} placeholder="What will you ship together?" value={goal} onChange={(e) => setGoal(e.target.value)} />
                </label>
                <fieldset className="fieldset">
                    <legend className="fieldset-legend">Duration</legend>
                    <div className="flex flex-wrap gap-4">
                        {DURATIONS.map((days) => (
                            <label key={days} className="flex items-center gap-2 cursor-pointer">
                                <input type="radio" name="duration" className="radio radio-primary radio-sm" checked={durationDays === days} onChange={() => setDurationDays(days)} />
                                {days} days
                            </label>
                        ))}
                    </div>
                </fieldset>
                <fieldset className="fieldset">
                    <legend className="fieldset-legend">Tasks ({MIN_TASKS} to {MAX_TASKS}, at least one each)</legend>
                    <ul className="flex flex-col gap-3">
                        {tasks.map((task, index) => (
                            <li key={task.key} className="flex flex-wrap gap-2">
                                <input type="text" className="input w-full sm:w-auto sm:flex-1" maxLength={MAX_TASK} aria-label={`Task ${index + 1}`} placeholder={`Task ${index + 1}`} value={task.text} onChange={(e) => changeTask(task.key, { text: e.target.value })} />
                                <select className="select flex-1 sm:flex-none sm:w-36" aria-label={`Who does task ${index + 1}`} value={task.assignee} onChange={(e) => changeTask(task.key, { assignee: e.target.value })}>
                                    <option value="me">You</option>
                                    <option value="partner">{partnerLabel}</option>
                                </select>
                                <button type="button" className="btn btn-ghost" aria-label={`Remove task ${index + 1}`} disabled={tasks.length <= MIN_TASKS} onClick={() => removeTask(task.key)}>
                                    <span aria-hidden="true">✕</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                    <button type="button" className="btn btn-sm btn-outline self-start mt-2" disabled={tasks.length >= MAX_TASKS} onClick={addTask}>Add task</button>
                </fieldset>
                {error && <p role="alert" className="text-error text-sm break-words">{error}</p>}
                <div className="card-actions justify-end mt-2">
                    <Link to="/sprints" className="btn btn-ghost">Cancel</Link>
                    <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Sending..." : "Send invitation"}</button>
                </div>
            </div>
        </form>
    )
}

const NewSprint = () => {
    const connections = useSelector((store) => store.connections);
    const { error, retry } = useLoad("/user/connection", addConnections);

    if (error) return <ErrorState message={error} onRetry={retry} />;
    if (!connections) return <Spinner />;

    const users = connections.filter(Boolean);

    return (
        <div className="w-full max-w-2xl mx-auto my-10">
            <h1 className="text-2xl font-bold mb-2">New sprint</h1>
            <p className="opacity-70 mb-6">A sprint is a small goal you build with one connection in a few days. You each take some tasks, and both confirm when it ships.</p>
            {users.length === 0 ? (
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body items-center text-center gap-4">
                        <p>You need a connection to start a sprint with.</p>
                        <Link to="/" className="btn btn-primary">Find developers</Link>
                    </div>
                </div>
            ) : (
                <SprintInviteForm users={users} />
            )}
        </div>
    )
}

export default NewSprint
