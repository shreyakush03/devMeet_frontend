import { useEffect, useId } from "react";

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

export default Modal
