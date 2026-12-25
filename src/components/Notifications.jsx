import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import { BASE_URL } from "../utils/baseurl";
import { setNotifications } from "../utils/notificationsSlice";

const POLL_MS = 60 * 1000;

// where each kind leads, and what it says after the name
const KINDS = {
    sprintInvitation: { path: ({ _id }) => "/sprints/" + _id, text: ({ durationDays }) => `invited you to a ${durationDays}-day sprint` },
    sprintAccepted: { path: ({ _id }) => "/sprints/" + _id, text: () => "accepted your sprint invitation" },
    sprintDeclined: { path: ({ _id }) => "/sprints/" + _id, text: () => "declined your sprint invitation" },
    connectionRequest: { path: () => "/requests", text: () => "wants to connect" },
};

// a bell with what is waiting for the user, and the answers to their invitations
const Notifications = ({ onNavigate }) => {
    const dispatch = useDispatch();
    const { pathname } = useLocation();
    const notifications = useSelector((store) => store.notifications);

    // on every page change, on return to the window, and each minute while it is visible
    useEffect(() => {
        let latest = 0; // only the newest request counts, and none after leaving
        const load = async () => {
            if (document.hidden) return;
            const request = ++latest;
            try {
                const res = await axios.get(BASE_URL + "/notifications", { withCredentials: true, timeout: 30000 });
                if (request === latest && Array.isArray(res.data?.data)) dispatch(setNotifications(res.data));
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

    // a kind added to the server later is skipped until this page knows it
    const data = (notifications?.data || []).filter((item) => KINDS[item.type]);
    const total = notifications?.total || 0;
    const summary = total ? `${total} new` : "No new notifications";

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
                        {data.map((item) => (
                            <li key={item._id}>
                                <Link to={KINDS[item.type].path(item)} onClick={onNavigate} className="block rounded-box px-3 py-2 hover:bg-base-100 focus-visible:bg-base-100">
                                    <span className="block text-sm font-medium break-words">{item.user?.firstName || "Deleted account"} {KINDS[item.type].text(item)}</span>
                                    {item.goal && <span className="block text-sm opacity-70 break-words">{item.goal}</span>}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
                {total > data.length && <p className="text-sm opacity-70 px-3 py-2">Showing the newest {data.length} of {total}</p>}
            </div>
            <span role="status" className="sr-only">{total > 0 ? `${total} new ${total === 1 ? "notification" : "notifications"}` : ""}</span>
        </div>
    )
}

export default Notifications
