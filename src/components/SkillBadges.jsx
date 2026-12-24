const SkillBadges = ({ skills }) => {
    if (!skills?.length) return null;
    return (
        <div className="flex flex-wrap gap-2">
            {skills.map((skill, index) => (
                <span key={`${skill}-${index}`} className="badge badge-outline h-auto break-all">{skill}</span>
            ))}
        </div>
    )
}

export default SkillBadges
