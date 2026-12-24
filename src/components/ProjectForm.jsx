import { useState } from "react";
import axios from "axios";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";

const Field = ({ label, children }) => (
    <label className="fieldset">
        <span className="fieldset-legend">{label}</span>
        {children}
    </label>
)

// adds a project, or edits the one given
const ProjectForm = ({ project, onSaved, onCancel }) => {
    const [title, setTitle] = useState(project?.title || "");
    const [description, setDescription] = useState(project?.description || "");
    const [techStack, setTechStack] = useState((project?.techStack || []).join(", "));
    const [repoUrl, setRepoUrl] = useState(project?.repoUrl || "");
    const [liveUrl, setLiveUrl] = useState(project?.liveUrl || "");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setPending(true);
        setError("");
        try {
            const res = await axios({
                method: project ? "patch" : "post",
                url: BASE_URL + "/projects" + (project ? "/" + project._id : ""),
                data: {
                    title, description, repoUrl, liveUrl,
                    techStack: techStack.split(",").map((tech) => tech.trim()).filter(Boolean),
                },
                withCredentials: true,
                timeout: 30000,
            });
            onSaved(res.data.data);
        } catch (err) {
            setError(getErrorMessage(err));
            setPending(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="card bg-base-300 shadow-sm">
            <div className="card-body p-5">
                <h2 className="card-title">{project ? "Edit project" : "New project"}</h2>
                <Field label="Title">
                    <input type="text" className="input w-full" required maxLength={80} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
                </Field>
                <Field label="Description">
                    <textarea className="textarea w-full" required maxLength={1000} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
                </Field>
                <Field label="Tech stack (comma separated, up to 10)">
                    <input type="text" className="input w-full" placeholder="React, Node.js" value={techStack} onChange={(e) => setTechStack(e.target.value)} />
                </Field>
                <Field label="Source code link (optional)">
                    <input type="url" className="input w-full" maxLength={500} placeholder="https://github.com/you/project" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} />
                </Field>
                <Field label="Live demo link (optional)">
                    <input type="url" className="input w-full" maxLength={500} placeholder="https://" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} />
                </Field>
                {error && <p role="alert" className="text-error text-sm break-words">{error}</p>}
                <div className="card-actions justify-end mt-2">
                    <button type="button" className="btn btn-ghost" disabled={pending} onClick={onCancel}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Saving..." : "Save"}</button>
                </div>
            </div>
        </form>
    )
}

export default ProjectForm
