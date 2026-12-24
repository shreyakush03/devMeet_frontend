import Avatar from "./Avatar";
import SkillBadges from "./SkillBadges";
import SprintRecord from "./SprintRecord";

// how a user looks to others: used by the feed and by the preview on the profile page
const UserCard = ({ user, className = "" }) => {
    const { firstName, lastName, username, age, gender, about, skills } = user;

    return (
        <div className={`card bg-base-200 w-full max-w-96 shadow-lg overflow-hidden ${className}`}>
            <Avatar user={user} shape="rounded-none" className="w-full h-64 text-7xl" />
            <div className="card-body min-h-0 overflow-y-auto">
                <h2 className="card-title block break-words">
                    {firstName} {lastName}
                    {age && <span className="font-normal">, {age}</span>}
                </h2>
                {(username || gender) && (
                    <p className="text-sm opacity-70 break-all grow-0">
                        {[username && `@${username}`, gender].filter(Boolean).join(" · ")}
                    </p>
                )}
                <SprintRecord record={user.sprintRecord} />
                {about && <p className="break-words grow-0">{about}</p>}
                <SkillBadges skills={skills} />
            </div>
        </div>
    )
}

export default UserCard;
