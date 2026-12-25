import { useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { useCompleteLogin } from '../utils/useCompleteLogin'
import { clearSuspended } from '../utils/suspendedSlice'
import ResendVerification from './ResendVerification'
import GoogleButton from './GoogleButton'

const Login = () => {
  const [emailId, setEmailid] = useState("")
  const [password, setPassword] = useState("")
  const [error,setError] =  useState("")
  const [pending, setPending] = useState(false)
  const completeLogin = useCompleteLogin();
  const dispatch = useDispatch();
  const suspended = useSelector((store) => store.suspended) // why the last session ended
  const notice = useLocation().state?.notice // e.g. sent here right after signing up
  const [unverified, setUnverified] = useState("") // address waiting for verification

  // function that will actually make an api call to login
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setUnverified("");
    dispatch(clearSuspended());
    setPending(true);
    try {
      const res = await axios.post(
        BASE_URL + "/login", {
        emailId: emailId.trim(),
        password
      }, { withCredentials: true, timeout: 30000 });
      completeLogin(res.data)
    }
    catch (err) {
      if (err.response?.status === 403 && err.response.data?.code === "EMAIL_NOT_VERIFIED") {
        setUnverified(emailId.trim().toLowerCase());
      }
      setError(getErrorMessage(err));
      setPending(false);
    }
  }

  return (
    <div className="flex items-center justify-center my-10">
      <form onSubmit={handleLogin} className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">Login</h2>
          {notice && <p role="status" className="text-success text-sm text-center">{notice}</p>}
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Email Id</legend>
            <input
              type="email"
              className="input w-full"
              aria-label="Email Id"
              autoComplete="email"
              required
              value={emailId}
              onChange={(e) => setEmailid(e.target.value)} />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Password</legend>
            <input
              type="password"
              className="input w-full"
              aria-label="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)} />
            <Link to="/forgot-password" state={{ emailId }} className="link link-primary justify-self-end">Forgot password?</Link>
          </fieldset>
          {(error || suspended) && <p role="alert" className="text-error font-semibold text-center text-sm">{error || suspended}</p>}
          {unverified && <ResendVerification key={unverified} emailId={unverified} />}
          <div className="card-actions justify-center my-3">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Logging in..." : "Login"}
            </button>
          </div>
          <GoogleButton />
          <p className="text-center">New here? <Link to="/signup" className="link link-primary">Sign up</Link></p>
        </div>
      </form>
    </div>
  )
}

export default Login
