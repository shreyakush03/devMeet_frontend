import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import OnlineDot from "./OnlineDot";
import SafetyActions from "./SafetyActions";
import SkillBadges from "./SkillBadges";
import SprintRecord from "./SprintRecord";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { addConnections } from "../utils/connectionsSlice";
import { useLoad } from "../utils/useLoad";
import { useUnreadCounts } from "../utils/useUnreadCounts";
import { usePresence } from "../utils/useLiveStatus";

const Connections = () => {
    const connections = useSelector((store) => store.connections);
    const { error, retry } = useLoad("/user/connection", addConnections);
    const unread = useUnreadCounts();
    const online = usePresence((connections || []).filter(Boolean).map((user) => user._id));

    if (error) return <ErrorState message={error} onRetry={retry} />;
    if (!connections) return <Spinner />;

    // null if that account was deleted; those with unread messages come first
    const users = connections.filter(Boolean)
        .sort((a, b) => Boolean(unread?.[b._id]) - Boolean(unread?.[a._id]));

    return (
        <div className="w-full max-w-2xl mx-auto my-10">
            <h1 className="text-2xl font-bold text-center mb-6">Connections</h1>
            {users.length === 0 ? (
                <p className="text-center">No connections yet.</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {users.map((user) => {
                        const details = [user.age, user.gender].filter(Boolean).join(", ");
                        const count = unread?.[user._id] || 0;
                        return (
                            <li key={user._id} className="card bg-base-200 shadow-sm">
                                <div className="card-body p-4 flex-row items-center gap-4">
                                    <div className="relative shrink-0">
                                        <Avatar user={user} />
                                        {online[user._id] && <OnlineDot />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h2 className="font-semibold break-all">{user.firstName} {user.lastName}</h2>
                                        {user.username && <p className="text-sm opacity-70 break-all">@{user.username}</p>}
                                        {details && <p>{details}</p>}
                                        {user.about && <p className="break-words">{user.about}</p>}
                                        <SkillBadges skills={user.skills} />
                                        <SprintRecord record={user.sprintRecord} showKudos />
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            <Link to={`/chat/${user._id}`} className="btn btn-sm btn-primary">
                                                Message
                                                {count > 0 && (
                                                    <>
                                                        <span aria-hidden="true" className="badge badge-sm badge-secondary">{count > 99 ? "99+" : count}</span>
                                                        <span className="sr-only">, {count} unread {count === 1 ? "message" : "messages"}</span>
                                                    </>
                                                )}
                                            </Link>
                                            <Link to={`/sprints/new?with=${user._id}`} className="btn btn-sm btn-outline">Start a sprint</Link>
                                        </div>
                                    </div>
                                    <SafetyActions user={user} connected className="self-start" />
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}

export default Connections
