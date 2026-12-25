import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import axios from "axios";
import Avatar from "./Avatar";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { getSessionEndCount } from "../utils/clearSession";
import { SAFETY_REQUEST, focusAfterRemoval, restoreUser, unblockUser } from "../utils/safety";

const BlockedRow = ({ user, onUnblocked }) => {
    const dispatch = useDispatch();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const busy = useRef(false);

    const unblock = async () => {
        if (busy.current) return;
        busy.current = true;
        setPending(true);
        setError("");
        const sessionEnds = getSessionEndCount();
        try {
            await unblockUser(user._id);
            if (sessionEnds !== getSessionEndCount()) return;
            restoreUser(dispatch, user._id);
            onUnblocked(user._id);
            focusAfterRemoval();
        } catch (err) {
            setError(getErrorMessage(err));
            busy.current = false;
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
                </div>
                {/* aria-disabled, because a disabled button would lose keyboard focus */}
                <button type="button" className="btn btn-sm btn-outline ml-auto" aria-disabled={pending} aria-label={`Unblock ${user.firstName}`} onClick={unblock}>
                    {pending ? "Unblocking..." : "Unblock"}
                </button>
                {error && <p role="alert" className="text-error text-sm w-full break-words">{error}</p>}
            </div>
        </li>
    )
}

const BlockedUsers = () => {
    const [users, setUsers] = useState(null);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let ignore = false;
        axios.get(BASE_URL + "/blocks", SAFETY_REQUEST)
            .then((res) => {
                if (ignore) return;
                if (!Array.isArray(res.data?.data)) throw new Error("Unexpected response from server");
                setUsers(res.data.data);
            })
            .catch((err) => { if (!ignore) setError(getErrorMessage(err)); });
        return () => { ignore = true; };
    }, [attempt]);

    const retry = () => {
        setError("");
        setAttempt((n) => n + 1);
    }

    const removeRow = (userId) => setUsers((shown) => shown.filter((user) => user._id !== userId));

    if (!users) return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />;

    return (
        <div className="w-full max-w-2xl mx-auto my-10">
            <h1 data-focus-after-removal className="text-2xl font-bold text-center mb-6">Blocked users</h1>
            {users.length === 0 ? (
                <p className="text-center">You haven't blocked anyone.</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {users.map((user) => <BlockedRow key={user._id} user={user} onUnblocked={removeRow} />)}
                </ul>
            )}
            <p className="text-center mt-6"><Link to="/profile" className="link link-primary">Back to profile</Link></p>
        </div>
    )
}

export default BlockedUsers
