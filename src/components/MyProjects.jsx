import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import ProjectCard from "./ProjectCard";
import ProjectForm from "./ProjectForm";
import Spinner from "./Spinner";
import ErrorState from "./ErrorState";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { addUser } from "../utils/userSlice";

const REQUEST_OPTIONS = { withCredentials: true, timeout: 30000 };

const VisibilitySetting = () => {
    const dispatch = useDispatch();
    const isPublic = useSelector((store) => Boolean(store.user?.isPublic));
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    const handleChange = async (e) => {
        setPending(true);
        setError("");
        try {
            const res = await axios.patch(BASE_URL + "/profile/edit", { isPublic: e.target.checked }, REQUEST_OPTIONS);
            dispatch(addUser(res.data.info));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setPending(false);
        }
    }

    return (
        <div className="card bg-base-200 shadow-sm mb-6">
            <div className="card-body p-5">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <span>
                        <span className="font-semibold block">Public account</span>
                        <span className="text-sm opacity-70">
                            {isPublic ? "Everyone on DevMeet can see your projects." : "Only your connections can see your projects."}
                        </span>
                    </span>
                    <input type="checkbox" className="toggle toggle-primary shrink-0" checked={isPublic} disabled={pending} onChange={handleChange} />
                </label>
                {error && <p role="alert" className="text-error text-sm">{error}</p>}
            </div>
        </div>
    )
}

const MyProject = ({ project, onEdit, onDeleted }) => {
    const [confirming, setConfirming] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    const handleDelete = async () => {
        setPending(true);
        setError("");
        try {
            await axios.delete(`${BASE_URL}/projects/${project._id}`, REQUEST_OPTIONS);
            onDeleted(project._id);
        } catch (err) {
            setError(getErrorMessage(err));
            setPending(false);
        }
    }

    return (
        <ProjectCard project={project}>
            {error && <p role="alert" className="text-error text-sm">{error}</p>}
            <div className="card-actions justify-end items-center">
                {confirming ? (
                    <>
                        <span className="text-sm">Delete this project?</span>
                        <button type="button" className="btn btn-sm btn-ghost" disabled={pending} onClick={() => setConfirming(false)}>Keep</button>
                        <button type="button" className="btn btn-sm btn-error" disabled={pending} onClick={handleDelete}>Yes, delete</button>
                    </>
                ) : (
                    <>
                        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirming(true)}>Delete</button>
                        <button type="button" className="btn btn-sm btn-outline" onClick={() => onEdit(project._id)}>Edit</button>
                    </>
                )}
            </div>
        </ProjectCard>
    )
}

const MyProjects = () => {
    const [projects, setProjects] = useState(null);
    const [editing, setEditing] = useState(null); // a project's id, or "new"
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let ignore = false;
        axios.get(BASE_URL + "/projects/mine", REQUEST_OPTIONS)
            .then((res) => {
                if (ignore) return;
                if (!Array.isArray(res.data?.data)) throw new Error("Unexpected response from server");
                setProjects(res.data.data);
            })
            .catch((err) => { if (!ignore) setError(getErrorMessage(err)); });
        return () => { ignore = true; };
    }, [attempt]);

    const retry = () => {
        setError("");
        setAttempt((n) => n + 1);
    }

    if (!projects) return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />;

    const close = () => setEditing(null);
    const handleAdded = (project) => {
        setProjects((all) => [project, ...all]);
        close();
    }
    const handleEdited = (project) => {
        setProjects((all) => all.map((old) => old._id === project._id ? project : old));
        close();
    }
    const handleDeleted = (id) => setProjects((all) => all.filter((project) => project._id !== id));

    return (
        <div className="w-full max-w-2xl mx-auto my-10">
            <div className="flex items-center justify-between gap-4 mb-6">
                <h1 className="text-2xl font-bold">My Projects</h1>
                <button type="button" className="btn btn-primary" disabled={editing !== null} onClick={() => setEditing("new")}>Add project</button>
            </div>
            <VisibilitySetting />
            {editing === "new" && <div className="mb-4"><ProjectForm onSaved={handleAdded} onCancel={close} /></div>}
            {projects.length === 0 && editing !== "new" && (
                <p className="text-center">You haven't added any projects yet.</p>
            )}
            <ul className="flex flex-col gap-4">
                {projects.map((project) => editing === project._id
                    ? <li key={project._id}><ProjectForm project={project} onSaved={handleEdited} onCancel={close} /></li>
                    : <MyProject key={project._id} project={project} onEdit={setEditing} onDeleted={handleDeleted} />)}
            </ul>
        </div>
    )
}

export default MyProjects
