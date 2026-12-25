import { useEffect, useId, useRef, useState } from "react";
import { getErrorMessage } from "../utils/getErrorMessage";
import { getSessionEndCount } from "../utils/clearSession";
import { blockUser, removeConnection, reportUser } from "../utils/safety";

const MAX_DETAILS = 1000; // same as the server

const REASONS = [
    ["spam", "Spam"],
    ["harassment", "Harassment"],
    ["fake_profile", "Fake profile"],
    ["inappropriate", "Inappropriate content"],
    ["underage", "Under 18"],
    ["other", "Something else"],
];

// a native modal dialog: it keeps focus inside and gives it back when closed
const Modal = ({ title, pending, onClose, dialogRef, children }) => {
    const titleId = useId();

    useEffect(() => {
        if (!dialogRef.current.open) dialogRef.current.showModal();
    }, [dialogRef]);

    return (
        <dialog
            ref={dialogRef}
            className="modal text-left cursor-auto"
            // daisyUI's fade keeps it hidden at first, and then nothing inside can take focus
            style={{ transition: "none" }}
            aria-labelledby={titleId}
            onClose={onClose}
            onCancel={(e) => { if (pending) e.preventDefault(); }}
            // preventing only `cancel` does not stop a second Escape
            onKeyDown={(e) => { if (pending && e.key === "Escape") e.preventDefault(); }}>
            <div className="modal-box">
                <h2 id={titleId} className="text-lg font-bold break-words mb-3">{title}</h2>
                {children}
            </div>
        </dialog>
    )
}

// sends once at a time. `onDone` runs after a success, unless the session has ended meanwhile
const useSubmit = () => {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const busy = useRef(false);

    const submit = async (request, onDone) => {
        if (busy.current) return;
        busy.current = true;
        setPending(true);
        setError("");
        const sessionEnds = getSessionEndCount();
        try {
            await request();
            if (sessionEnds === getSessionEndCount()) onDone();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            busy.current = false;
            setPending(false);
        }
    };

    return { pending, error, setError, submit };
}

const ErrorText = ({ error }) => error && <p role="alert" className="text-error text-sm break-words mt-3">{error}</p>

const CONFIRMATIONS = {
    block: {
        title: (name) => `Block ${name}?`,
        text: (name) => `You and ${name} will no longer see each other anywhere on DevMeet, and an open sprint between you is cancelled. ${name} isn't told, and unblocking brings back your connection and chat, but not the sprint.`,
        button: "Block",
        busy: "Blocking...",
        request: blockUser,
    },
    remove: {
        title: (name) => `Remove ${name} from your connections?`,
        text: (name) => `This is permanent: you can't connect with ${name} again, and an open sprint between you is cancelled. ${name} isn't told.`,
        button: "Remove connection",
        busy: "Removing...",
        request: removeConnection,
    },
};

export const ConfirmDialog = ({ kind, user, onDone, onClose }) => {
    const { title, text, button, busy, request } = CONFIRMATIONS[kind];
    const { pending, error, submit } = useSubmit();
    const dialogRef = useRef(null);
    const close = () => { if (!pending) dialogRef.current.close(); };

    return (
        <Modal title={title(user.firstName)} pending={pending} onClose={onClose} dialogRef={dialogRef}>
            <p className="break-words">{text(user.firstName)}</p>
            <ErrorText error={error} />
            {/* aria-disabled, because a disabled button would lose keyboard focus */}
            <div className="modal-action flex-wrap">
                <button type="button" className="btn" aria-disabled={pending} onClick={close}>Cancel</button>
                <button type="button" className="btn btn-error" aria-disabled={pending} onClick={() => submit(() => request(user._id), onDone)}>
                    {pending ? busy : button}
                </button>
            </div>
        </Modal>
    )
}

// `onSent(blocked)` runs on success; the dialog then stays open to say so
export const ReportDialog = ({ user, onSent, onClose }) => {
    const [reason, setReason] = useState("");
    const [details, setDetails] = useState("");
    const [block, setBlock] = useState(true);
    const [sent, setSent] = useState("");
    const { pending, error, setError, submit } = useSubmit();
    const dialogRef = useRef(null);
    const doneButton = useRef(null);
    const close = () => { if (!pending) dialogRef.current.close(); };

    // the form is gone by now
    useEffect(() => {
        if (sent) doneButton.current?.focus();
    }, [sent]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const text = details.trim();
        if (!reason) return setError("Choose a reason");
        if (reason === "other" && !text) return setError("Tell us what happened in the details");
        // the server rejects any other key
        const body = { userId: user._id, reason, block };
        if (text) body.details = text;
        submit(() => reportUser(body), () => {
            setSent(block ? `Report sent. Thank you. You have blocked ${user.firstName}.` : "Report sent. Thank you.");
            onSent(block);
        });
    };

    return (
        <Modal title={`Report ${user.firstName}`} pending={pending} onClose={onClose} dialogRef={dialogRef}>
            {sent ? (
                <>
                    <p role="status" className="break-words">{sent}</p>
                    <div className="modal-action">
                        <button ref={doneButton} type="button" className="btn btn-primary" onClick={close}>Close</button>
                    </div>
                </>
            ) : (
                <form onSubmit={handleSubmit} noValidate>
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend">Reason</legend>
                        <select className="select w-full" aria-label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)}>
                            <option value="" disabled>Select a reason</option>
                            {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </fieldset>
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend">{reason === "other" ? "Details" : "Details (optional)"}</legend>
                        <textarea
                            className="textarea w-full"
                            aria-label="Details"
                            required={reason === "other"}
                            maxLength={MAX_DETAILS}
                            value={details}
                            onChange={(e) => setDetails(e.target.value)} />
                    </fieldset>
                    <label className="label whitespace-normal mt-2">
                        <input type="checkbox" className="checkbox checkbox-sm" checked={block} onChange={(e) => setBlock(e.target.checked)} />
                        <span className="min-w-0 break-words">Also block {user.firstName}</span>
                    </label>
                    <ErrorText error={error} />
                    <div className="modal-action flex-wrap">
                        <button type="button" className="btn" aria-disabled={pending} onClick={close}>Cancel</button>
                        <button type="submit" className="btn btn-primary" aria-disabled={pending}>
                            {pending ? "Sending..." : "Send report"}
                        </button>
                    </div>
                </form>
            )}
        </Modal>
    )
}
