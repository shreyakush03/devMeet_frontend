import Avatar from "./Avatar";
import SkillBadges from "./SkillBadges";
import SprintRecord from "./SprintRecord";
import { getPhotoSrc } from "../utils/photo";

// how a user looks to others: used by the feed and by the preview on the profile page
// `fill`: take the height of the parent, which the photo then shares with the text
const UserCard = ({ user, fill = false }) => {
    const { firstName, lastName, username, age, gender, about, skills } = user;
    const shared = user.sharedSkills?.filter((skill) => skills?.includes(skill)) || [];
    const hasPhoto = Boolean(getPhotoSrc(user.photoUrl));
    let photoSize = hasPhoto ? "h-80" : "h-56";
    let textSize = "";
    // the text takes what it needs up to a limit and scrolls beyond it, the photo gets the rest
    if (fill) {
        photoSize = "flex-1 min-h-0";
        textSize = hasPhoto ? "flex-none max-h-[42%]" : "flex-none max-h-[60%]";
    }

    return (
        <div className={`card bg-base-200 w-full max-w-96 shadow-lg overflow-hidden ${fill ? "h-full" : ""}`}>
            <Avatar user={user} shape="rounded-none" className={`w-full text-7xl ${photoSize}`} />
            <div className={`card-body min-h-0 overflow-y-auto p-4 gap-1.5 ${textSize}`}>
                <h2 className="card-title block break-words text-2xl font-bold leading-tight">
                    {firstName} {lastName}
                    {age && <span className="font-normal">, {age}</span>}
                </h2>
                {(username || gender) && (
                    <p className="text-sm opacity-70 break-words grow-0">
                        {[username && `@${username}`, gender].filter(Boolean).join(" · ")}
                    </p>
                )}
                {shared.length > 0 && (
                    <p className="text-sm font-semibold grow-0">
                        {shared.length} {shared.length === 1 ? "skill" : "skills"} in common
                    </p>
                )}
                <SkillBadges skills={skills} shared={shared} />
                {/* not on the feed card, where height is scarce */}
                <SprintRecord record={user.sprintRecord} showKudos={!fill} />
                {about && <p className="break-words grow-0">{about}</p>}
            </div>
        </div>
    )
}

export default UserCard;
