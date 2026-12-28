export const SPRINT_REQUEST = { withCredentials: true, timeout: 30000 };

const DAY_MS = 24 * 60 * 60 * 1000;
// how long after the deadline the server still accepts changes
const GRACE_MS = 2 * DAY_MS;

export const KUDOS = {
    reliable: "Reliable",
    communicator: "Great communicator",
    problemSolver: "Problem solver",
    cleanCode: "Clean code",
    creative: "Creative",
    helpful: "Helpful",
};

const dayWord = (days) => (days === 1 ? "day" : "days");
export const dayCount = (days) => `${days} ${dayWord(days)}`;
export const moreDays = (days) => `${days} more ${dayWord(days)}`;

export const partnerName = (sprint) => sprint.partner?.firstName || "Deleted account";

export const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const timeLeft = (endsAt) => {
    const end = new Date(endsAt);
    const now = new Date();
    if (now > end) {
        const last = new Date(end.getTime() + GRACE_MS).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
        return `Deadline passed: confirm by ${last}`;
    }
    // calendar days; rounded, because a day with a clock change isn't 24 hours
    const days = Math.round((startOfDay(end) - startOfDay(now)) / DAY_MS);
    if (days === 0) return "Ends today";
    return `${dayCount(days)} left`;
}
