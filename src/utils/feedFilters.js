// the developer feed's filters, as they are kept in the URL
export const FILTER_NAMES = ["q", "skills", "gender", "minAge", "maxAge"];

export const splitSkills = (text) => text.split(",").map((skill) => skill.trim()).filter(Boolean);

// every filter as a string, "" when it is not set
export const readFilters = (searchParams) =>
    Object.fromEntries(FILTER_NAMES.map((name) => [name, (searchParams.get(name) || "").trim()]));

// a query string of the set filters only, always in the same order: "" when there are none.
// Values are not checked here, the server rejects the invalid ones with a message.
export const toFilterQuery = (filters) =>
    new URLSearchParams(FILTER_NAMES.filter((name) => filters[name]).map((name) => [name, filters[name]])).toString();
