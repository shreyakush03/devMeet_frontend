export const MIN_AGE = 18;
export const MAX_AGE = 100;
export const UNDER_AGE_MESSAGE = `You must be ${MIN_AGE} or older to use DevMeet`;
const INVALID_AGE_MESSAGE = `Enter your age as a whole number up to ${MAX_AGE}`;

// same rule as the backend; `text` is what was typed, "" means it is fine
export const getAgeProblem = (text) => {
  const value = text.trim();
  if (!/^\d+$/.test(value) || Number(value) > MAX_AGE) return INVALID_AGE_MESSAGE;
  return Number(value) < MIN_AGE ? UNDER_AGE_MESSAGE : "";
};

// why the signed in user can't use the app yet: "missing", "underage" or null
export const getAgeGate = (user) => {
  if (user.age == null) return "missing";
  return user.age < MIN_AGE ? "underage" : null;
};
