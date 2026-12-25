import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { loadGoogleScript } from '../utils/loadGoogleScript'
import { useCompleteLogin } from '../utils/useCompleteLogin'
import { clearSuspended } from '../utils/suspendedSlice'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

// Google wants initialize() called once, so it forwards to whichever button is mounted
let onCredential = null
let initialized = false

const GoogleSignIn = () => {
  const completeLogin = useCompleteLogin()
  const dispatch = useDispatch()
  const container = useRef(null)
  const busy = useRef(false)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false;

    const signIn = async ({ credential }) => {
      if (busy.current) return;
      busy.current = true;
      setError("");
      dispatch(clearSuspended());
      setPending(true);
      try {
        const res = await axios.post(BASE_URL + "/auth/google", { credential }, { withCredentials: true, timeout: 30000 });
        // even if the page changed meanwhile, the session now exists
        completeLogin(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
        setPending(false);
        busy.current = false;
      }
    };

    const render = async () => {
      try {
        const google = await loadGoogleScript();
        if (ignore) return;
        onCredential = signIn;
        if (!initialized) {
          google.initialize({ client_id: CLIENT_ID, callback: (response) => onCredential?.(response) });
          initialized = true;
        }
        container.current.replaceChildren();
        google.renderButton(container.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          // Google accepts 200-400px
          width: Math.min(400, Math.max(200, container.current.clientWidth)),
        });
      } catch (err) {
        if (ignore) return;
        setError(err.message);
        setLoadFailed(true);
      }
    };
    render();

    return () => { ignore = true; };
  }, [attempt, completeLogin, dispatch]);

  const retry = () => {
    setError("")
    setLoadFailed(false)
    setAttempt((n) => n + 1)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="divider my-0">or</div>
      <div
        ref={container}
        inert={pending}
        className={`w-full flex justify-center ${pending ? "opacity-50" : ""}`} />
      {pending && <p role="status" className="text-sm text-center">Signing in...</p>}
      {error && <p role="alert" className="text-error font-semibold text-center text-sm break-words">{error}</p>}
      {loadFailed && <button type="button" className="btn btn-outline btn-sm" onClick={retry}>Try again</button>}
    </div>
  )
}

// nothing at all, divider included, when Google sign-in isn't configured
const GoogleButton = () => CLIENT_ID ? <GoogleSignIn /> : null

export default GoogleButton
