import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { addUser } from "./userSlice";
import { clearSession } from "./clearSession";

// what every successful sign in does, whichever way it happened
export const useCompleteLogin = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    return useCallback((user) => {
        clearSession(dispatch); // nothing from a previous user may survive
        dispatch(addUser(user));
        navigate("/");
    }, [dispatch, navigate]);
};
