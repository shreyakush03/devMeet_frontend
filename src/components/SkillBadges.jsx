// `shared` skills are the viewer's too: they come first, filled in and ticked
const SkillBadges = ({ skills, shared = [] }) => {
    if (!skills?.length) return null;
    const isShared = (skill) => shared.includes(skill);
    const ordered = [...skills.filter(isShared), ...skills.filter((skill) => !isShared(skill))];
    return (
        <div className="flex flex-wrap gap-2">
            {ordered.map((skill, index) => (
                <span key={`${skill}-${index}`} className={`badge h-auto break-all ${isShared(skill) ? "badge-primary" : "badge-outline"}`}>
                    {isShared(skill) && <span aria-hidden="true">✓</span>}
                    {skill}
                    {isShared(skill) && <span className="sr-only"> (in common)</span>}
                </span>
            ))}
        </div>
    )
}

export default SkillBadges
