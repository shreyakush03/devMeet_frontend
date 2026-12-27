import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { focusAfterRemoval } from "../utils/safety";

const storageKey = (userId) => `skillsHintDismissed:${userId}`;

// storage can be unavailable: the hint then comes back after a reload
const wasDismissed = (userId) => {
    try {
        return Boolean(localStorage.getItem(storageKey(userId)));
    } catch {
        return false;
    }
};

// for someone without skills, who can't be matched by them
const SkillsHint = () => {
    const user = useSelector((store) => store.user);
    const [dismissed, setDismissed] = useState(() => wasDismissed(user?._id));

    if (dismissed || user?.skills?.length !== 0) return null;

    const dismiss = () => {
        setDismissed(true);
        try {
            localStorage.setItem(storageKey(user._id), "1");
        } catch {
            // see above
        }
        focusAfterRemoval();
    };

    return (
        <div className="w-full max-w-96 mx-auto mb-3 flex items-center gap-2">
            <p className="flex-1 text-xs">
                <Link to="/profile" className="link link-primary">Add skills to your profile</Link> to see better matches first.
            </p>
            <button type="button" className="btn btn-ghost btn-xs btn-circle" aria-label="Dismiss the skills hint" onClick={dismiss}>
                <span aria-hidden="true">✕</span>
            </button>
        </div>
    )
}

export default SkillsHint
