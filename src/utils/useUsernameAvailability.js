import { useEffect, useState } from "react";
import axios from "axios";
import { BASE_URL } from "./baseurl";
import { USERNAME_PATTERN } from "./username";

const DEBOUNCE_MS = 400;

// {available, message} for `username`, or null while unknown. Only a hint: the
// server decides again on submit, so a failed check stays silent.
export const useUsernameAvailability = (username) => {
    const [result, setResult] = useState(null);

    useEffect(() => {
        if (!USERNAME_PATTERN.test(username)) return;
        let ignore = false; // drop answers for a name that has since changed
        const check = async () => {
            try {
                const res = await axios.get(BASE_URL + "/username/available", { params: { username }, withCredentials: true, timeout: 30000 });
                if (ignore || typeof res.data?.available !== "boolean") return;
                setResult({ username, available: res.data.available, message: res.data.message });
            } catch {
                // nothing to show
            }
        };
        const timer = setTimeout(check, DEBOUNCE_MS);
        return () => {
            ignore = true;
            clearTimeout(timer);
        };
    }, [username]);

    return result?.username === username ? result : null;
};
