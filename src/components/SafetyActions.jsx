import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { ConfirmDialog, ReportDialog } from "./SafetyDialogs";
import { hideUser } from "../utils/safetySlice";
import { getSessionEndCount } from "../utils/clearSession";
import { focusAfterRemoval } from "../utils/safety";

// the menu for removing, blocking and reporting one person. Arrow keys and the rest stay
// marked with data-safety, so that the feed doesn't take them for a swipe
const SafetyActions = ({ user, connected = false, disabled = false, className = "", buttonClassName = "btn-ghost" }) => {
    const dispatch = useDispatch();
    const [open, setOpen] = useState(false);
    const [dialog, setDialog] = useState(null); // "remove", "block" or "report"
    const menuId = useId();
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const menuRef = useRef(null);
    const mounted = useRef(false);
    const blockedIn = useRef(null); // the session in which a report also blocked

    const hide = useCallback(() => {
        dispatch(hideUser(user._id));
        focusAfterRemoval();
    }, [dispatch, user._id]);

    const hideIfBlocked = useCallback(() => {
        const session = blockedIn.current;
        blockedIn.current = null;
        if (session === getSessionEndCount()) hide();
    }, [hide]);

    // leaving the page with the confirmation still open must not keep the person on screen
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            hideIfBlocked();
        };
    }, [hideIfBlocked]);

    useEffect(() => {
        if (!open) return;
        menuRef.current.querySelector("button").focus();
        const closeOutside = (e) => { if (!rootRef.current.contains(e.target)) setOpen(false); };
        document.addEventListener("pointerdown", closeOutside);
        return () => document.removeEventListener("pointerdown", closeOutside);
    }, [open]);

    const choose = (kind) => {
        setOpen(false);
        buttonRef.current.focus(); // where focus returns when the dialog closes
        setDialog(kind);
    };

    const onKeyDown = (e) => {
        if (!open) return;
        if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
            buttonRef.current.focus();
            return;
        }
        if (e.key === "Tab") return setOpen(false);
        const items = [...menuRef.current.querySelectorAll("button")];
        const index = items.indexOf(document.activeElement);
        const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        items.at(next % items.length).focus();
    };

    // the person goes once the report's confirmation has been closed
    const onReported = (blocked) => {
        if (!blocked) return;
        blockedIn.current = getSessionEndCount();
        if (!mounted.current) hideIfBlocked();
    };

    const closeDialog = () => {
        setDialog(null);
        hideIfBlocked();
    };

    const item = (kind, label) => (
        <li role="none">
            <button type="button" role="menuitem" tabIndex={-1} onClick={() => choose(kind)}>{label}</button>
        </li>
    )

    return (
        <div ref={rootRef} data-safety className={`relative shrink-0 ${className}`} onKeyDown={onKeyDown}>
            <button
                ref={buttonRef}
                type="button"
                className={`btn btn-sm btn-circle ${buttonClassName}`}
                aria-label={`More options for ${user.firstName}`}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                aria-disabled={disabled}
                onClick={() => { if (!disabled) setOpen(!open); }}>
                <span aria-hidden="true" className="text-xl leading-none">⋮</span>
            </button>
            {open && (
                <ul ref={menuRef} id={menuId} role="menu" aria-label={`Options for ${user.firstName}`} className="menu absolute right-0 top-full z-20 mt-1 w-52 rounded-box border border-base-content/20 bg-base-100 p-2 text-left shadow-lg">
                    {connected && item("remove", "Remove connection")}
                    {item("block", "Block")}
                    {item("report", "Report")}
                </ul>
            )}
            {(dialog === "remove" || dialog === "block") && <ConfirmDialog kind={dialog} user={user} onDone={hide} onClose={closeDialog} />}
            {dialog === "report" && <ReportDialog user={user} onSent={onReported} onClose={closeDialog} />}
        </div>
    )
}

export default SafetyActions
