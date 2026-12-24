import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import { BASE_URL } from "./baseurl";
import { getErrorMessage } from "./getErrorMessage";

// GET `path` and store the `data` array using `action` (must be a stable action creator)
export const useLoad = (path, action, enabled = true) => {
    const dispatch = useDispatch();
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!enabled) return;
        let ignore = false; // drop responses that arrive after leaving the page or logging out
        const load = async () => {
            try {
                // timeout: some backend error paths never send a response
                const res = await axios.get(BASE_URL + path, { withCredentials: true, timeout: 30000 });
                if (ignore) return;
                if (!Array.isArray(res.data?.data)) throw new Error("Unexpected response from server");
                setError("");
                dispatch(action(res.data.data));
            } catch (err) {
                if (!ignore) setError(getErrorMessage(err));
            }
        };
        load();
        return () => { ignore = true; };
    }, [path, action, enabled, attempt, dispatch]);

    const retry = () => {
        setError("");
        setAttempt((n) => n + 1);
    };

    return { error, retry };
};
