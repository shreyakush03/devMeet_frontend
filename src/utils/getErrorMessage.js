export const getErrorMessage = (err) =>
  typeof err?.response?.data === "string" && err.response.data
    ? err.response.data
    : err?.response?.data?.message || err?.message || "Something went wrong";
