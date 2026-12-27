import { useState } from 'react'
import { getPhotoSrc } from '../utils/photo'

// the same person gets the same colour on every page. The lightness is low enough
// for white text on every hue
const getColor = (seed) => {
    let hash = 0;
    for (const char of seed) hash = Math.imul(hash, 31) + char.codePointAt(0) | 0;
    // mixed well, because the ids of accounts made one after another are almost the same
    hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    return `hsl(${((hash ^ (hash >>> 16)) >>> 0) % 360} 45% 30%)`;
}

// photo if there is one and it loads, otherwise initials
const Avatar = ({ user, className = "w-12 h-12", shape = "rounded-full" }) => {
    const [failedSrc, setFailedSrc] = useState(null);
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    const initials = [user.firstName, user.lastName].map((name) => name?.[0]).join("").toUpperCase() || "?";

    const src = getPhotoSrc(user.photoUrl);

    if (src && failedSrc !== src) {
        return (
            <img
                className={`${className} ${shape} object-cover shrink-0`}
                draggable={false}
                src={src}
                alt={fullName}
                onError={() => setFailedSrc(src)} />
        )
    }

    return (
        <div
            role="img"
            aria-label={fullName}
            style={{ backgroundColor: getColor(String(user._id || fullName)) }}
            className={`${className} ${shape} text-white flex items-center justify-center font-semibold shrink-0`}>
            {initials}
        </div>
    )
}

export default Avatar
