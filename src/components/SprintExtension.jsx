import { useEffect, useRef, useState } from "react";
import { dayCount, moreDays, partnerName } from "../utils/sprints";

const CHOICES = [1, 3, 7];

// asking the partner for more time, and answering when they ask
const SprintExtension = ({ sprint, pending, act }) => {
    const [choosing, setChoosing] = useState(false);
    const opener = useRef(null);
    const refocus = useRef(false);
    const { extension, extensionsLeft } = sprint;
    const name = partnerName(sprint);

    useEffect(() => {
        if (choosing || !refocus.current) return;
        refocus.current = false;
        opener.current?.focus();
    }, [choosing]);

    const close = () => {
        refocus.current = true;
        setChoosing(false);
    }

    const ask = async (days) => {
        if (await act("post", "/extension", { days })) setChoosing(false);
    }

    if (extension?.status === "pending") {
        const more = moreDays(extension.days);
        if (extension.isMine) {
            return (
                <div className="flex flex-wrap items-center gap-2">
                    <p role="status" className="text-sm break-words min-w-0">Waiting for {name} to answer your request for {more}.</p>
                    <button type="button" className="btn btn-sm btn-outline" disabled={pending} onClick={() => act("delete", "/extension")}>Withdraw</button>
                </div>
            )
        }
        return (
            <div role="status" className="alert alert-info flex flex-wrap justify-between">
                <p className="font-semibold break-words min-w-0">{name} asks for {more}.</p>
                <div className="flex gap-2">
                    <button type="button" className="btn btn-sm" disabled={pending} onClick={() => act("post", "/extension/decline")}>Decline</button>
                    <button type="button" className="btn btn-sm btn-neutral" disabled={pending} onClick={() => act("post", "/extension/accept")}>Accept</button>
                </div>
            </div>
        )
    }

    const declined = extension?.status === "declined" && extension.isMine;
    const canAsk = extensionsLeft > 0;
    if (!declined && !canAsk) return null;

    return (
        <div className="flex flex-col items-start gap-2">
            {declined && <p role="status" className="text-sm opacity-70 break-words">{name} declined your request for {moreDays(extension.days)}.</p>}
            {canAsk && (choosing ? (
                <div role="group" aria-label="Ask for more time" className="flex flex-wrap items-center gap-2" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
                    <span className="text-sm">How much more?</span>
                    {CHOICES.map((days, index) => (
                        <button key={days} type="button" className="btn btn-sm btn-outline" autoFocus={index === 0} disabled={pending} onClick={() => ask(days)}>{dayCount(days)}</button>
                    ))}
                    <button type="button" className="btn btn-sm btn-ghost" onClick={close}>Cancel</button>
                </div>
            ) : (
                <button ref={opener} type="button" className="btn btn-sm btn-outline" onClick={() => setChoosing(true)}>Ask for more time</button>
            ))}
        </div>
    )
}

export default SprintExtension
