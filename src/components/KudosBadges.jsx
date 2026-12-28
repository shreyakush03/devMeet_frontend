import { KUDOS } from "../utils/sprints";

// `items` are {tag, count}; a tag this page doesn't know is left out
const KudosBadges = ({ items, label }) => {
    const known = items?.filter((item) => KUDOS[item.tag]) || [];
    if (!known.length) return null;
    return (
        <ul className="flex flex-wrap gap-2" aria-label={label}>
            {known.map(({ tag, count }) => (
                <li key={tag} className="badge badge-soft badge-secondary h-auto">
                    {KUDOS[tag]}{count > 1 && ` ×${count}`}
                </li>
            ))}
        </ul>
    )
}

export default KudosBadges
