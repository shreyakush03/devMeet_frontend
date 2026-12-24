import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import { BASE_URL } from "../utils/baseurl";
import { setInvitations } from "../utils/invitationsSlice";
import { SPRINT_REQUEST, partnerName } from "../utils/sprints";

const POLL_MS = 60 * 1000;

// a bell with the sprint invitations waiting for an answer
const Notifications = ({ onNavigate }) => {
    const dispatch = useDispatch();
    const { pathname } = useLocation();
    const invitations = useSelector((store) => store.invitations);

    // on every page change, on return to the window, and each minute while it is visible
    useEffect(() => {
        let latest = 0; // only the newest request counts, and none after leaving
        const load = async () => {
            if (document.hidden) return;
            const request = ++latest;
            try {
                const res = await axios.get(BASE_URL + "/sprints/invitations", SPRINT_REQUEST);
                if (request === latest && Array.isArray(res.data?.data)) dispatch(setInvitations(res.data));
            } catch {
                // in the background: keep what is shown and try again next time
            }
        };
        load();
        const timer = setInterval(load, POLL_MS);
        window.addEventListener("focus", load);
        document.addEventListener("visibilitychange", load);
        return () => {
            latest = -1;
            clearInterval(timer);
            window.removeEventListener("focus", load);
            document.removeEventListener("visibilitychange", load);
        };
    }, [pathname, dispatch]);

    const data = invitations?.data || [];
    const total = invitations?.total || 0;
    const summary = total ? `${total} sprint ${total === 1 ? "invitation" : "invitations"}` : "No new notifications";

    return (
        <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" aria-label={`Notifications: ${summary}`} className="btn btn-ghost btn-circle">
                <span className="indicator">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9" />
                    </svg>
                    {total > 0 && <span aria-hidden="true" className="indicator-item badge badge-primary badge-xs">{total > 9 ? "9+" : total}</span>}
                </span>
            </div>
            <div tabIndex={0} className="dropdown-content bg-base-300 border border-base-content/20 rounded-box z-10 mt-3 w-60 sm:w-80 p-2 shadow-lg">
                <p className="font-semibold px-3 py-2">Notifications</p>
                {data.length === 0 ? (
                    <p className="text-sm opacity-70 px-3 pb-2">{summary}</p>
                ) : (
                    <ul className="max-h-80 overflow-y-auto">
                        {data.map((sprint) => (
                            <li key={sprint._id}>
                                <Link to={`/sprints/${sprint._id}`} onClick={onNavigate} className="block rounded-box px-3 py-2 hover:bg-base-100 focus-visible:bg-base-100">
                                    <span className="block text-sm font-medium break-words">{partnerName(sprint)} invited you to a {sprint.durationDays}-day sprint</span>
                                    <span className="block text-sm opacity-70 break-words">{sprint.goal}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
                {total > data.length && <Link to="/sprints" onClick={onNavigate} className="link text-sm block px-3 py-2">See all {total}</Link>}
            </div>
            <span role="status" className="sr-only">{total > 0 ? summary : ""}</span>
        </div>
    )
}

export default Notifications
