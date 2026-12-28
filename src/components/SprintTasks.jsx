import { useEffect, useRef, useState } from "react";
import { partnerName } from "../utils/sprints";

// the same limits as the server's
const MIN_TASKS = 2;
const MAX_TASKS = 10;
const MAX_TASK = 200;

const MyTask = ({ task, active, canDelete, pending, act, onDeleted }) => {
    const [draft, setDraft] = useState(null); // the text while editing
    const [confirming, setConfirming] = useState(false);
    const editButton = useRef(null);
    const deleteButton = useRef(null);
    const refocus = useRef(null); // the button to return to
    const editable = active && !task.done;

    useEffect(() => {
        if (draft !== null || confirming) return;
        refocus.current?.current?.focus();
        refocus.current = null;
    }, [draft, confirming]);

    const close = (button) => {
        refocus.current = button;
        setDraft(null);
        setConfirming(false);
    }

    const save = async (e) => {
        e.preventDefault();
        const text = draft.trim();
        if (!text) return;
        if (text === task.text || await act("patch", `/tasks/${task._id}`, { text })) close(editButton);
    }

    const remove = async () => {
        if (await act("delete", `/tasks/${task._id}`)) onDeleted();
    }

    const escape = (button) => (e) => {
        if (e.key === "Escape" && !pending) close(button);
    }

    if (editable && draft !== null) {
        return (
            <li>
                <form onSubmit={save} onKeyDown={escape(editButton)} className="flex flex-wrap justify-end gap-2">
                    <input type="text" className="input w-full" autoFocus required maxLength={MAX_TASK} aria-label="Task" value={draft} onChange={(e) => setDraft(e.target.value)} />
                    <button type="button" className="btn btn-sm btn-ghost" disabled={pending} onClick={() => close(editButton)}>Cancel</button>
                    <button type="submit" className="btn btn-sm btn-primary" disabled={pending || !draft.trim()}>Save</button>
                </form>
            </li>
        )
    }

    return (
        <li className="flex flex-col gap-2">
            <div className="flex items-start gap-2">
                <label className="flex items-start gap-3 flex-1 min-w-0">
                    {/* not disabled while saving, which would drop keyboard focus */}
                    <input
                        type="checkbox"
                        className="checkbox checkbox-primary checkbox-sm shrink-0"
                        checked={task.done}
                        disabled={!active}
                        aria-disabled={pending}
                        onChange={(e) => act("patch", `/tasks/${task._id}`, { done: e.target.checked })} />
                    <span className="min-w-0 break-words">{task.text}</span>
                </label>
                {editable && (
                    <div className="flex shrink-0">
                        <button ref={editButton} type="button" className="btn btn-ghost btn-xs" aria-label={`Edit task: ${task.text}`} onClick={() => { setConfirming(false); setDraft(task.text); }}>Edit</button>
                        {canDelete && <button ref={deleteButton} type="button" className="btn btn-ghost btn-xs" aria-label={`Delete task: ${task.text}`} onClick={() => setConfirming(true)}>Delete</button>}
                    </div>
                )}
            </div>
            {editable && canDelete && confirming && (
                <div role="group" aria-label="Confirm deleting the task" className="flex flex-wrap items-center justify-end gap-2" onKeyDown={escape(deleteButton)}>
                    <span className="text-sm">Delete this task?</span>
                    <button type="button" className="btn btn-sm" autoFocus disabled={pending} onClick={() => close(deleteButton)}>Keep</button>
                    <button type="button" className="btn btn-sm btn-error" disabled={pending} onClick={remove}>Delete</button>
                </div>
            )}
        </li>
    )
}

const AddTask = ({ full, pending, act }) => {
    const [text, setText] = useState("");
    const input = useRef(null);

    // typed text stays even if the list filled up meanwhile
    if (full && !text) return <p className="text-sm opacity-70">A sprint holds up to {MAX_TASKS} tasks.</p>;

    const handleSubmit = async (e) => {
        e.preventDefault();
        const sent = text.trim();
        if (!sent || full) return;
        if (!await act("post", "/tasks", { text: sent })) return;
        // anything typed while saving is kept
        setText((current) => current.trim() === sent ? "" : current);
        input.current?.focus();
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-wrap justify-end gap-2">
            <input ref={input} type="text" className="input input-sm flex-1 min-w-40" maxLength={MAX_TASK} aria-label="New task for you" placeholder="Add a task for yourself" value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="btn btn-sm btn-outline" disabled={pending || full || !text.trim()}>Add a task</button>
        </form>
    )
}

const SprintTasks = ({ sprint, pending, act }) => {
    const heading = useRef(null);
    const active = sprint.status === "active";
    const mine = sprint.tasks.filter((task) => task.isMine);
    const theirs = sprint.tasks.filter((task) => !task.isMine);
    const done = sprint.tasks.filter((task) => task.done).length;
    const canDelete = mine.length > 1 && sprint.tasks.length > MIN_TASKS;

    return (
        <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-5">
                <p className="text-sm">{done} of {sprint.tasks.length} tasks done</p>
                <progress className="progress progress-primary w-full" value={done} max={sprint.tasks.length} aria-label="Tasks done" />
                <h2 ref={heading} tabIndex={-1} className="font-semibold mt-2">Your tasks</h2>
                <ul className="flex flex-col gap-2">
                    {mine.map((task) => (
                        <MyTask key={task._id} task={task} active={active} canDelete={canDelete} pending={pending} act={act} onDeleted={() => heading.current?.focus()} />
                    ))}
                </ul>
                {active && (
                    <>
                        <AddTask full={sprint.tasks.length >= MAX_TASKS} pending={pending} act={act} />
                        {(sprint.confirmedByMe || sprint.confirmedByPartner) && (
                            <p className="text-sm text-warning">Adding, reopening or deleting a task withdraws the shipping confirmations.</p>
                        )}
                    </>
                )}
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

export default SprintTasks
