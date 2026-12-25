import { useRef, useState } from "react";
import { splitSkills } from "../utils/feedFilters";

const GENDERS = { male: "Male", female: "Female", others: "Others" };

// what the inputs start with: values they cannot show (from a hand edited URL) are left out
const toDraft = (filters) => ({
    ...filters,
    skills: splitSkills(filters.skills).join(", "),
    gender: Object.hasOwn(GENDERS, filters.gender) ? filters.gender : "",
    minAge: /^\d+$/.test(filters.minAge) ? filters.minAge : "",
    maxAge: /^\d+$/.test(filters.maxAge) ? filters.maxAge : "",
});

const isAge = (value) => /^\d+$/.test(value) && Number(value) >= 18 && Number(value) <= 100;

const findProblem = ({ skills, minAge, maxAge }) => {
    if (splitSkills(skills).length > 10) return "Choose at most 10 skills";
    if ((minAge && !isAge(minAge)) || (maxAge && !isAge(maxAge))) return "Ages must be whole numbers from 18 to 100";
    if (minAge && maxAge && Number(minAge) > Number(maxAge)) return "Minimum age cannot be more than maximum age";
    return "";
};

// one removable chip for every active filter
const toChips = (filters) => {
    const { q, gender, minAge, maxAge } = filters;
    const skills = splitSkills(filters.skills);
    const chips = [];
    if (q) chips.push({ id: "q", label: `Search: ${q}`, name: `search ${q}`, change: { q: "" } });
    skills.forEach((skill, index) => chips.push({
        id: `skill-${index}`, label: skill, name: `skill ${skill}`,
        change: { skills: skills.filter((_, i) => i !== index).join(",") },
    }));
    if (gender) {
        const label = Object.hasOwn(GENDERS, gender) ? GENDERS[gender] : gender;
        chips.push({ id: "gender", label, name: `gender ${label}`, change: { gender: "" } });
    }
    if (minAge) chips.push({ id: "minAge", label: `Age from ${minAge}`, name: `minimum age ${minAge}`, change: { minAge: "" } });
    if (maxAge) chips.push({ id: "maxAge", label: `Age up to ${maxAge}`, name: `maximum age ${maxAge}`, change: { maxAge: "" } });
    return chips;
};

// `filters` are the applied ones; the inputs hold a draft until it is submitted
const FeedFilters = ({ filters, onApply }) => {
    const applied = JSON.stringify(filters);
    const [draft, setDraft] = useState(() => toDraft(filters));
    const [draftFor, setDraftFor] = useState(applied);
    const [open, setOpen] = useState(false);
    const [problem, setProblem] = useState("");
    const toggleRef = useRef(null);

    // the URL changed (back, forward, a chip): the inputs follow it
    if (draftFor !== applied) {
        setDraftFor(applied);
        setDraft(toDraft(filters));
        setProblem("");
    }

    const chips = toChips(filters);
    const setField = (name) => (e) => setDraft({ ...draft, [name]: e.target.value });

    const apply = (next) => {
        setProblem("");
        setDraft(toDraft(next)); // the URL does not change when only spacing did
        onApply(next);
    };

    const handleSearch = (e) => {
        e.preventDefault();
        apply({ ...filters, q: draft.q.trim() });
    };

    const handlePanel = (e) => {
        e.preventDefault();
        const next = {
            q: draft.q.trim(),
            skills: splitSkills(draft.skills).join(","),
            gender: draft.gender,
            minAge: draft.minAge.trim(),
            maxAge: draft.maxAge.trim(),
        };
        const found = findProblem(next);
        if (found) return setProblem(found);
        apply(next);
        setOpen(false);
        toggleRef.current.focus(); // the panel is gone, so is the focused button
    };

    const clearAll = () => apply({ q: "", skills: "", gender: "", minAge: "", maxAge: "" });

    const renderAge = (name, label) => (
        <fieldset className="fieldset flex-1 min-w-0">
            <legend className="fieldset-legend">{label}</legend>
            <input type="text" inputMode="numeric" className="input w-full" aria-label={label} value={draft[name]} onChange={setField(name)} />
        </fieldset>
    )

    return (
        <div className="w-full max-w-96 mx-auto mb-6 flex flex-col gap-3">
            <div className="flex gap-2">
                <form role="search" onSubmit={handleSearch} className="flex-1 min-w-0">
                    <input
                        type="search"
                        enterKeyHint="search"
                        className="input w-full"
                        aria-label="Search developers by name or username"
                        placeholder="Name or @username"
                        maxLength={50}
                        value={draft.q}
                        onChange={setField("q")} />
                </form>
                <button
                    type="button"
                    ref={toggleRef}
                    className="btn btn-outline"
                    aria-expanded={open}
                    aria-controls="feed-filters"
                    onClick={() => setOpen(!open)}>
                    Filters
                    {chips.length > 0 && <span className="badge badge-primary badge-sm">{chips.length}<span className="sr-only"> active</span></span>}
                </button>
            </div>

            <form id="feed-filters" aria-label="Filters" noValidate hidden={!open} onSubmit={handlePanel} className="card card-border bg-base-200">
                <div className="card-body p-4 gap-2">
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend">Skills (comma separated)</legend>
                        <input type="text" className="input w-full" aria-label="Skills, comma separated" value={draft.skills} onChange={setField("skills")} />
                    </fieldset>
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend">Gender</legend>
                        <select className="select w-full" aria-label="Gender" value={draft.gender} onChange={setField("gender")}>
                            <option value="">Any</option>
                            {Object.entries(GENDERS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </fieldset>
                    <div className="flex gap-3">
                        {renderAge("minAge", "Minimum age")}
                        {renderAge("maxAge", "Maximum age")}
                    </div>
                    {problem && <p role="alert" className="text-error text-sm">{problem}</p>}
                    <div className="card-actions justify-end mt-2">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>Clear all</button>
                        <button type="submit" className="btn btn-primary btn-sm">Apply</button>
                    </div>
                </div>
            </form>

            {chips.length > 0 && (
                <ul aria-label="Active filters" className="flex flex-wrap gap-2">
                    {chips.map((chip) => (
                        <li key={chip.id} className="max-w-full">
                            <button
                                type="button"
                                className="badge badge-soft badge-primary h-auto max-w-full gap-2 cursor-pointer"
                                aria-label={`Remove filter ${chip.name}`}
                                onClick={() => apply({ ...filters, ...chip.change })}>
                                <span className="break-all">{chip.label}</span>
                                <span aria-hidden="true">✕</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default FeedFilters
