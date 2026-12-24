import { useState } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import Avatar from "./Avatar";
import SkillBadges from "./SkillBadges";
import { BASE_URL } from "../utils/baseurl";
import { getErrorMessage } from "../utils/getErrorMessage";
import { removeUserFromFeed } from "../utils/feedSlice";

const UserCard = ({ user, showActions = true }) => {
    const dispatch = useDispatch();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [canSkip, setCanSkip] = useState(false);
    const { _id, firstName, lastName, username, age, gender, about, skills } = user;
    const details = [age, gender].filter(Boolean).join(", ");

    const sendRequest = async (status) => {
        setPending(true);
        setError("");
        setCanSkip(false);
        try {
            await axios.post(`${BASE_URL}/request/send/${status}/${_id}`, {}, { withCredentials: true, timeout: 30000 });
            dispatch(removeUserFromFeed(_id));
        } catch (err) {
            setError(getErrorMessage(err));
            // a request already exists or the user is gone: retrying can never succeed
            setCanSkip([400, 404].includes(err?.response?.status));
            setPending(false);
        }
    };

    return (
        <div className="card bg-base-200 w-full max-w-96 shadow-sm">
            <figure className="pt-8">
                <Avatar user={user} className="w-40 h-40 text-4xl" />
            </figure>
            <div className="card-body">
                <h2 className="card-title break-all">{firstName} {lastName}</h2>
                {username && <p className="text-sm opacity-70 break-all">@{username}</p>}
                {details && <p>{details}</p>}
                {about && <p className="break-words">{about}</p>}
                <SkillBadges skills={skills} />
                {showActions && (
                    <>
                        {error && <p role="alert" className="text-error text-sm">{error}</p>}
                        <div className="card-actions justify-center mt-3">
                            <button className="btn btn-secondary" disabled={pending} onClick={() => sendRequest("ignored")}>Ignore</button>
                            <button className="btn btn-primary" disabled={pending} onClick={() => sendRequest("interested")}>Interested</button>
                            {canSkip && (
                                <button className="btn btn-ghost" onClick={() => dispatch(removeUserFromFeed(_id))}>Skip</button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}

export default UserCard;
