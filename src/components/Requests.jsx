import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import axios from "axios";
import Avatar from "./Avatar";
import SafetyActions from "./SafetyActions";
import SkillBadges from "./SkillBadges";
import SprintRecord from "./SprintRecord";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { addRequests, removeRequest } from "../utils/requestsSlice";
import { clearConnections } from "../utils/connectionsSlice";
import { removeNotification } from "../utils/notificationsSlice";
import { useLoad } from "../utils/useLoad";

const RequestRow = ({ request }) => {
    const dispatch = useDispatch();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const user = request.fromUserId;

    const review = async (status) => {
        setPending(true);
        setError("");
        try {
            await axios.post(`${BASE_URL}/request/review/${status}/${request._id}`, {}, { withCredentials: true, timeout: 30000 });
            if (status === "accepted") dispatch(clearConnections());
            dispatch(removeNotification({ _id: request._id, types: ["connectionRequest"] }));
            dispatch(removeRequest(request._id));
        } catch (err) {
            setError(getErrorMessage(err));
            setPending(false);
        }
    };

    return (
        <li className="card bg-base-200 shadow-sm">
            <div className="card-body p-4 flex-row flex-wrap items-center gap-4">
                <Avatar user={user} />
                <div className="flex-1 min-w-40">
                    <h2 className="font-semibold break-all">{user.firstName} {user.lastName}</h2>
                    {user.username && <p className="text-sm opacity-70 break-all">@{user.username}</p>}
                    <SkillBadges skills={user.skills} />
                    <SprintRecord record={user.sprintRecord} />
                </div>
                <SafetyActions user={user} className="self-start" />
                <div className="flex gap-2 ml-auto">
                    <button className="btn btn-sm btn-secondary" disabled={pending} onClick={() => review("rejected")}>Reject</button>
                    <button className="btn btn-sm btn-primary" disabled={pending} onClick={() => review("accepted")}>Accept</button>
                </div>
                {error && <p role="alert" className="text-error text-sm w-full">{error}</p>}
            </div>
        </li>
    )
}

const RequestList = () => {
    const requests = useSelector((store) => store.requests);
    const { error, retry } = useLoad("/user/requests/received", addRequests);

    if (error) return <ErrorState message={error} onRetry={retry} />;
    if (!requests) return <Spinner />;

    // the sender is null if that account was deleted
    const rows = requests.filter((request) => request.fromUserId);

    return (
        <div className="w-full max-w-2xl mx-auto my-10">
            <h1 className="text-2xl font-bold text-center mb-6">Connection Requests</h1>
            {rows.length === 0 ? (
                <p className="text-center">No pending requests.</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {rows.map((request) => <RequestRow key={request._id} request={request} />)}
                </ul>
            )}
        </div>
    )
}

const Requests = () => {
    const { key } = useLocation();
    // loads again when a notification links here while the page is already open
    return <RequestList key={key} />;
}

export default Requests
