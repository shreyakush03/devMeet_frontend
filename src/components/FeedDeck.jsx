import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import UserCard from "./UserCard";
import SafetyActions from "./SafetyActions";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { removeUserFromFeed } from "../utils/feedSlice";

const SWIPE_DISTANCE = 110; // px to drag before letting go counts as a choice
const DRAG_START = 8; // px of movement before a press becomes a drag
const EXIT_MS = 250;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The top card can be decided on by dragging, with the buttons or with the arrow keys.
// The buttons stay mounted between cards, so keyboard focus is kept.
// `busy` is a ref shared with undo, so that only one of the two runs at a time.
const FeedDeck = ({ users, onDecided, onPending, busy, undoing, undo }) => {
    const dispatch = useDispatch();
    const [user, nextUser] = users;
    const [dragX, setDragX] = useState(0);
    const [dragging, setDragging] = useState(false);
    const [leaving, setLeaving] = useState(null); // the status being sent
    const [error, setError] = useState("");
    const [canSkip, setCanSkip] = useState(false);
    const sectionRef = useRef(null);
    const startX = useRef(null);
    const [shownId, setShownId] = useState(user._id);

    // the card can also go without a decision, when its person is blocked
    if (shownId !== user._id) {
        setShownId(user._id);
        setError("");
        setCanSkip(false);
    }

    const showNext = () => {
        setError("");
        setCanSkip(false);
        dispatch(removeUserFromFeed(user._id));
    };

    const decide = async (status) => {
        if (busy.current) return;
        busy.current = true; // state would be too late to stop a fast double press
        onPending(true);
        startX.current = null;
        setDragging(false);
        setLeaving(status);
        setError("");
        setCanSkip(false);
        try {
            await Promise.all([
                axios.post(`${BASE_URL}/request/send/${status}/${user._id}`, {}, { withCredentials: true, timeout: 30000 }),
                wait(EXIT_MS), // let the card leave the screen
            ]);
            onDecided(status, user);
            showNext();
        } catch (err) {
            setError(getErrorMessage(err));
            // a request already exists or the user is gone: retrying can never succeed
            setCanSkip([400, 404].includes(err?.response?.status));
        } finally {
            busy.current = false;
            onPending(false);
            setLeaving(null);
            setDragX(0);
        }
    };

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
            // the options menu and dialogs use the keys themselves
            if (e.target.closest?.("[data-safety]") || document.querySelector("dialog[open]")) return;
            // leave the arrow keys alone while something else on the page has focus
            if (e.target !== document.body && !sectionRef.current?.contains(e.target)) return;
            if (e.key === "ArrowLeft") decide("ignored");
            else if (e.key === "ArrowRight") decide("interested");
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    });

    const resetDrag = () => {
        startX.current = null;
        setDragging(false);
        if (!busy.current) setDragX(0);
    };

    const onPointerDown = (e) => {
        if (busy.current || !e.isPrimary || e.button !== 0) return;
        startX.current = e.clientX;
    };

    const onPointerMove = (e) => {
        if (startX.current === null) return;
        if (e.buttons === 0) return resetDrag(); // released outside the card
        const distance = e.clientX - startX.current;
        if (!dragging) {
            if (Math.abs(distance) < DRAG_START) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
        }
        setDragX(distance);
    };

    const onPointerUp = (e) => {
        if (startX.current === null) return;
        const distance = e.clientX - startX.current;
        if (dragging && Math.abs(distance) >= SWIPE_DISTANCE) {
            decide(distance > 0 ? "interested" : "ignored");
        } else {
            resetDrag();
        }
    };

    let transform = `translateX(${dragX}px) rotate(${dragX / 20}deg)`;
    if (leaving) transform = leaving === "interested" ? "translateX(110vw) rotate(20deg)" : "translateX(-110vw) rotate(-20deg)";
    const stampOpacity = (direction) => Math.min(Math.max((dragX * direction) / SWIPE_DISTANCE, 0), 1);
    const isBusy = Boolean(leaving) || undoing;

    return (
        <section ref={sectionRef} data-focus-after-removal aria-label="Developers to connect with" className="grow flex flex-col items-center gap-4">
            {/* takes the height that is left on the screen, within limits */}
            <div className="relative w-full max-w-96 grow basis-0 min-h-[20rem] max-h-[36rem]">
                {nextUser && (
                    <div key={nextUser._id} className="absolute inset-0 scale-95 translate-y-6 opacity-60" aria-hidden="true" inert>
                        <UserCard user={nextUser} fill />
                    </div>
                )}
                <div
                    key={user._id}
                    className={`absolute inset-0 touch-pan-y select-none cursor-grab active:cursor-grabbing ${dragging ? "" : "transition-transform duration-250 motion-reduce:transition-none"}`}
                    style={{ transform }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={resetDrag}>
                    <UserCard user={user} fill />
                    <span aria-hidden="true" style={{ opacity: stampOpacity(1) }} className="badge badge-success badge-xl font-bold absolute top-6 left-6 -rotate-12">Interested</span>
                    <span aria-hidden="true" style={{ opacity: stampOpacity(-1) }} className="badge badge-error badge-xl font-bold absolute top-6 right-14 rotate-12">Ignore</span>
                </div>
                {/* on the other corner, where it adds no height */}
                {undo && (
                    <div className={`absolute top-2 left-2 z-10 transition-opacity motion-reduce:transition-none ${dragX || leaving ? "opacity-0" : ""}`}>
                        {undo}
                    </div>
                )}
                {/* over the card's corner but outside it, so that using it never starts a swipe */}
                {/* it would float over a card that has moved away, so it fades out with it */}
                <div className={`absolute top-2 right-2 z-10 transition-opacity motion-reduce:transition-none ${dragX || leaving ? "opacity-0" : ""}`}>
                    <SafetyActions
                        key={user._id}
                        user={user}
                        disabled={isBusy}
                        buttonClassName="border-0 bg-black/60 text-white hover:bg-black/80 aria-disabled:opacity-40" />
                </div>
            </div>

            {error && <p role="alert" className="text-error text-sm text-center break-words max-w-96">{error}</p>}
            {/* aria-disabled, because a disabled button would lose keyboard focus */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-4">
                <button type="button" className="btn btn-lg btn-outline btn-error max-sm:px-3 max-sm:text-base" aria-disabled={isBusy} onClick={() => decide("ignored")}>
                    <span aria-hidden="true">✕</span> Ignore
                </button>
                {canSkip && <button type="button" className="btn btn-lg btn-ghost max-sm:px-3 max-sm:text-base" onClick={showNext}>Skip</button>}
                <button type="button" className="btn btn-lg btn-primary max-sm:px-3 max-sm:text-base" aria-disabled={isBusy} onClick={() => decide("interested")}>
                    <span aria-hidden="true">♥</span> Interested
                </button>
            </div>
            <p className="text-xs opacity-60 text-center [@media(max-height:700px)]:sr-only">Swipe the card, or use the ← and → keys.</p>
        </section>
    )
}

export default FeedDeck
