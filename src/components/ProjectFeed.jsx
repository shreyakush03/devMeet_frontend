import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import Avatar from "./Avatar";
import ProjectCard from "./ProjectCard";
import SafetyActions from "./SafetyActions";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";

const fetchPage = async (before) => {
    const res = await axios.get(BASE_URL + "/feed/projects", { params: { before }, withCredentials: true, timeout: 30000 });
    if (!Array.isArray(res.data?.data)) throw new Error("Unexpected response from server");
    return res.data;
}

const Owner = ({ owner, isConnection, isMine }) => (
    <div className="flex items-center gap-3">
        <Avatar user={owner} className="w-10 h-10" />
        <div className="flex-1 min-w-0">
            <p className="font-semibold break-words">{owner.firstName} {owner.lastName}</p>
            {owner.username && <p className="text-sm opacity-70 break-all">@{owner.username}</p>}
        </div>
        <span className={`badge badge-soft shrink-0 ${isConnection ? "badge-primary" : ""}`}>{isConnection ? "Connection" : "Public"}</span>
        {!isMine && <SafetyActions user={owner} connected={isConnection} />}
    </div>
)

// projects of connections and of public accounts, newest first
const ProjectFeed = () => {
    const [projects, setProjects] = useState(null);
    const [nextCursor, setNextCursor] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const myId = useSelector((store) => store.user?._id);
    const hidden = useSelector((store) => store.hidden);

    useEffect(() => {
        let ignore = false;
        fetchPage()
            .then((page) => {
                if (ignore) return;
                setProjects(page.data);
                setNextCursor(page.nextCursor);
            })
            .catch((err) => { if (!ignore) setError(getErrorMessage(err)); });
        return () => { ignore = true; };
    }, [attempt]);

    const retry = () => {
        setError("");
        setAttempt((n) => n + 1);
    }

    const loadMore = async () => {
        setLoadingMore(true);
        setError("");
        try {
            const page = await fetchPage(nextCursor);
            setProjects((shown) => [...shown, ...page.data]);
            setNextCursor(page.nextCursor);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoadingMore(false);
        }
    }

    if (!projects) return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />;

    const shown = projects.filter((project) => !hidden[project.owner._id]);

    return (
        <div className="w-full max-w-2xl mx-auto pb-10">
            {shown.length === 0 && !nextCursor ? (
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body items-center text-center gap-4">
                        <h2 className="card-title">No projects yet</h2>
                        <p>Projects from your connections and from public accounts appear here.</p>
                        <Link to="/projects" className="btn btn-primary">Share your own</Link>
                    </div>
                </div>
            ) : (
                <>
                    <div className="flex justify-end mb-3">
                        <Link to="/projects" className="btn btn-sm btn-outline">Share a project</Link>
                    </div>
                    <ul className="flex flex-col gap-4">
                        {shown.map((project) => (
                            <ProjectCard
                                key={project._id}
                                project={project}
                                header={<Owner owner={project.owner} isConnection={project.isConnection} isMine={project.owner._id === myId} />} />
                        ))}
                    </ul>
                </>
            )}
            {error && <p role="alert" className="text-error text-sm text-center mt-4">{error}</p>}
            {nextCursor && (
                <div className="flex justify-center mt-6">
                    <button type="button" className="btn btn-outline" disabled={loadingMore} onClick={loadMore}>
                        {loadingMore ? "Loading..." : "Load more"}
                    </button>
                </div>
            )}
        </div>
    )
}

export default ProjectFeed
