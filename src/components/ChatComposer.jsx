import { useRef, useState } from "react";
import { getErrorMessage } from "../utils/getErrorMessage";

const MAX_LENGTH = 2000; // same as the server
const COUNTER_FROM = 1800;
const TYPING_EVERY_MS = 2000;

const ChatComposer = ({ partnerName, onSend, onType }) => {
    const typedAt = useRef(0);
    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    const text = draft.trim();
    const canSend = !sending && text.length > 0 && text.length <= MAX_LENGTH;

    const change = (event) => {
        setDraft(event.target.value);
        if (!event.target.value.trim() || Date.now() - typedAt.current < TYPING_EVERY_MS) return;
        typedAt.current = Date.now();
        onType();
    };

    const submit = async () => {
        if (!canSend) return;
        const sent = draft;
        setSending(true);
        setError("");
        setDraft(""); // free for the next message while this one is on its way
        try {
            await onSend(text);
        } catch (err) {
            // put the text back, ahead of anything typed since
            setDraft((current) => (current ? sent + "\n" + current : sent));
            setError("Not sent: " + getErrorMessage(err));
        } finally {
            setSending(false);
        }
    };

    const handleKeyDown = (event) => {
        // 229: Enter that only confirms an input method suggestion
        if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
        event.preventDefault();
        submit();
    };

    return (
        <form className="pt-2" onSubmit={(event) => { event.preventDefault(); submit(); }}>
            {error && <p role="alert" className="text-error text-sm break-words mb-1">{error}</p>}
            <div className="flex items-end gap-2">
                <textarea
                    className="textarea flex-1 min-w-0 resize-none"
                    rows={2}
                    maxLength={MAX_LENGTH}
                    aria-label={`Message to ${partnerName}`}
                    placeholder="Write a message"
                    value={draft}
                    onChange={change}
                    onKeyDown={handleKeyDown} />
                <button type="submit" className="btn btn-primary" disabled={!canSend}>
                    {sending ? "Sending..." : "Send"}
                </button>
            </div>
            {draft.length >= COUNTER_FROM && (
                <p className={`text-xs text-right mt-1 ${draft.length > MAX_LENGTH ? "text-error" : "opacity-70"}`}>{draft.length}/{MAX_LENGTH}</p>
            )}
        </form>
    )
}

export default ChatComposer
