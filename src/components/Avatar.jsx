import { useState } from 'react'

// photo if there is one and it loads, otherwise initials
const Avatar = ({ user, className = "w-12 h-12", shape = "rounded-full" }) => {
    const [failedSrc, setFailedSrc] = useState(null);
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    const initials = [user.firstName, user.lastName].map((name) => name?.[0]).join("").toUpperCase() || "?";

    if (user.photoUrl && failedSrc !== user.photoUrl) {
        return (
            <img
                className={`${className} ${shape} object-cover shrink-0`}
                draggable={false}
                src={user.photoUrl}
                alt={fullName}
                onError={() => setFailedSrc(user.photoUrl)} />
        )
    }

    return (
        <div
            role="img"
            aria-label={fullName}
            className={`${className} ${shape} bg-neutral text-neutral-content flex items-center justify-center font-semibold shrink-0`}>
            {initials}
        </div>
    )
}

export default Avatar
