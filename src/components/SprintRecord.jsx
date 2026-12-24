const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// a user's track record. Nothing when the server didn't send one
const SprintRecord = ({ record }) => {
    if (!record) return null;
    const { shipped, total, partners } = record;
    return (
        <p className="text-sm font-medium grow-0">
            {total === 0 ? "New to sprints" : `Shipped ${shipped} of ${plural(total, "sprint")} · ${plural(partners, "partner")}`}
        </p>
    )
}

export default SprintRecord
