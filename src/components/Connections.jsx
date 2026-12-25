import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import SkillBadges from "./SkillBadges";
import SprintRecord from "./SprintRecord";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { addConnections } from "../utils/connectionsSlice";
import { useLoad } from "../utils/useLoad";

const Connections = () => {
    const connections = useSelector((store) => store.connections);
    const { error, retry } = useLoad("/user/connection", addConnections);

    if (error) return <ErrorState message={error} onRetry={retry} />;
    if (!connections) return <Spinner />;

    const users = connections.filter(Boolean); // null if that account was deleted

    return (
        <div className="w-full max-w-2xl mx-auto my-10">
            <h1 className="text-2xl font-bold text-center mb-6">Connections</h1>
            {users.length === 0 ? (
                <p className="text-center">No connections yet.</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {users.map((user) => {
                        const details = [user.age, user.gender].filter(Boolean).join(", ");
                        return (
                            <li key={user._id} className="card bg-base-200 shadow-sm">
                                <div className="card-body p-4 flex-row items-center gap-4">
                                    <Avatar user={user} />
                                    <div className="flex-1 min-w-0">
                                        <h2 className="font-semibold break-all">{user.firstName} {user.lastName}</h2>
                                        {user.username && <p className="text-sm opacity-70 break-all">@{user.username}</p>}
                                        {details && <p>{details}</p>}
                                        {user.about && <p className="break-words">{user.about}</p>}
                                        <SkillBadges skills={user.skills} />
                                        <SprintRecord record={user.sprintRecord} />
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            <Link to={`/chat/${user._id}`} className="btn btn-sm btn-primary">Message</Link>
                                            <Link to={`/sprints/new?with=${user._id}`} className="btn btn-sm btn-outline">Start a sprint</Link>
                                        </div>
                                    </div>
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
