import { useEffect, useState } from 'react'
import Navbar from './Navbar'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Footer from './Footer'
import Spinner from './Spinner'
import ErrorState from './ErrorState'
import AgeGate from './AgeGate'
import { BASE_URL } from '../utils/baseurl'
import { useDispatch, useSelector } from 'react-redux'
import { addUser } from '../utils/userSlice'
import { getErrorMessage } from '../utils/getErrorMessage'
import { getAgeGate } from '../utils/age'
import { getSessionEndCount } from '../utils/clearSession'
import { useSocket } from '../utils/socket'
import axios from 'axios'

const PUBLIC_PATHS = ["/login", "/signup", "/check-email", "/forgot-password"]
// an email link must work whether or not someone is signed in
const OPEN_PATHS = ["/verify-email", "/reset-password"]
// usable before the age is given
const AGELESS_PATHS = ["/password", "/verify-email", "/reset-password"]

// Only redirects users who were already logged in when the page opened;
// after submitting the form, Login and Signup choose where to go.
const PublicOnly = ({ children }) => {
    const user = useSelector((store) => store.user)
    const [wasLoggedIn] = useState(() => Boolean(user))
    return wasLoggedIn ? <Navigate to="/" replace /> : children
}

const Body = () => {
    const dispatch = useDispatch();
    const { pathname } = useLocation();
    const userData = useSelector((store) => store.user)
    const [authChecked, setAuthChecked] = useState(false)
    const [error, setError] = useState("")
    const [attempt, setAttempt] = useState(0)
    useSocket(userData && !getAgeGate(userData) ? userData._id : null)

    useEffect(() => {
        let ignore = false;
        const sessionEnds = getSessionEndCount();
        const fetchUser = async () => { //fetch the profile of the user
            try {
                const res = await axios.get(BASE_URL + "/profile/view", { withCredentials: true, timeout: 30000 });
                if (ignore) return;
                if (!res.data?._id) throw new Error("Unexpected response from server");
                // an answer from before the session was cleared must not sign the user back in
                if (sessionEnds === getSessionEndCount()) dispatch(addUser(res.data))
                setAuthChecked(true)
            } catch (err) {
                if (ignore) return;
                // 401 (or 400): no valid session. Anything else is a real failure.
                if ([400, 401].includes(err?.response?.status)) setAuthChecked(true)
                else setError(getErrorMessage(err))
            }
        };
        fetchUser();
        return () => { ignore = true; };
    }, [attempt, dispatch]);

    const retry = () => {
        setError("")
        setAttempt((n) => n + 1)
    }

    const renderPage = () => {
        const path = pathname.replace(/\/+$/, "").toLowerCase()
        // before anything else, so no page under the gate mounts and makes requests
        const gate = userData && getAgeGate(userData)
        if (gate === "underage" || (gate === "missing" && !AGELESS_PATHS.includes(path))) {
            return <AgeGate reason={gate} user={userData} />
        }
        if (OPEN_PATHS.includes(path)) return <Outlet />
        if (!userData && !authChecked) {
            return error ? <ErrorState message={error} onRetry={retry} /> : <Spinner />
        }
        if (PUBLIC_PATHS.includes(path)) {
            return <PublicOnly key={path}><Outlet /></PublicOnly>
        }
        return userData ? <Outlet /> : <Navigate to="/login" replace />
    }

    return (<div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 px-4">
            {renderPage()}
        </main>
        <Footer />
    </div>
    )
}

export default Body
