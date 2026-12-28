import { useState } from "react";
import KudosBadges from "./KudosBadges";
import { KUDOS, partnerName } from "../utils/sprints";

const MAX_TAGS = 3; // same as the server

const SprintKudos = ({ sprint, pending, act }) => {
    const [tags, setTags] = useState([]);
    const { kudosGiven: given, kudosReceived: received = [], partner } = sprint;
    const name = partnerName(sprint);
    // an older server sends no kudos at all
    if (!given) return null;
    const canGive = partner && given.length === 0;
    if (!canGive && !given.length && !received.length) return null;

    const toggle = (tag) => setTags((all) => all.includes(tag) ? all.filter((other) => other !== tag) : [...all, tag]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (tags.length) act("post", "/kudos", { tags });
    }

    const list = (items) => <KudosBadges items={items.map((tag) => ({ tag }))} />;

    return (
        <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-5">
                <h2 className="card-title">Kudos</h2>
                {received.length > 0 && (
                    <>
                        <p className="text-sm break-words">{name} gave you</p>
                        {list(received)}
                    </>
                )}
                {given.length > 0 && (
                    <>
                        <p role="status" className="text-sm break-words">You gave {name}</p>
                        {list(given)}
                    </>
                )}
                {canGive && (
                    <form onSubmit={handleSubmit}>
                        <fieldset className="fieldset">
                            <legend className="fieldset-legend whitespace-normal break-all">Say what {name} did well</legend>
                            <p className="text-sm opacity-70">Choose up to {MAX_TAGS}. You can send kudos once.</p>
                            <div className="flex flex-wrap gap-x-4 gap-y-2 my-2">
                                {Object.entries(KUDOS).map(([tag, label]) => (
                                    <label key={tag} className="flex items-center gap-2 cursor-pointer text-sm">
                                        <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={tags.includes(tag)} disabled={!tags.includes(tag) && tags.length >= MAX_TAGS} onChange={() => toggle(tag)} />
                                        {label}
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <div className="card-actions justify-end">
                            <button type="submit" className="btn btn-sm btn-primary" disabled={pending || !tags.length}>Send kudos</button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}

export default SprintKudos
