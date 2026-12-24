import { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import AuthCard from './AuthCard'
import ResendVerification from './ResendVerification'
import Spinner from './Spinner'
import ErrorState from './ErrorState'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'

// keeps the router's history state and drops only the #token=... part
const removeTokenFromAddressBar = () =>
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)

const VerifyToken = ({ token }) => {
  const user = useSelector((store) => store.user)
  const [status, setStatus] = useState(token ? "verifying" : "invalid")
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return;
    let ignore = false; // StrictMode runs this twice; the endpoint accepts a repeat
    const verify = async () => {
      try {
        await axios.post(BASE_URL + "/verify-email", { token }, { withCredentials: true, timeout: 30000 });
        if (ignore) return;
        removeTokenFromAddressBar();
        setStatus("success");
      } catch (err) {
        if (ignore) return;
        if (err.response?.status === 400) {
          removeTokenFromAddressBar();
          setStatus("invalid");
        } else {
          // not a verdict on the link: keep the token so it can be retried
          setError(getErrorMessage(err));
          setStatus("error");
        }
      }
    };
    verify();
    return () => { ignore = true; };
  }, [token, attempt]);

  const retry = () => {
    setStatus("verifying")
    setAttempt((n) => n + 1)
  }

  if (status === "verifying") {
    return (
      <div className="text-center">
        <Spinner />
        <p>Verifying your email...</p>
      </div>
    )
  }

  if (status === "error") {
    return <ErrorState message={`Could not verify your email: ${error}`} onRetry={retry} />
  }

  const next = user
    ? <Link to="/" className="btn btn-primary">Continue</Link>
    : <Link to="/login" className="btn btn-primary">Login</Link>

  if (status === "success") {
    return (
      <AuthCard title="Email verified">
        <p role="status" className="text-center">Your email address is verified.</p>
        {next}
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Link not valid">
      <p role="alert" className="text-center">
        This verification link is invalid or has expired. If you have already verified, just continue. Otherwise request a new link.
      </p>
      <ResendVerification />
      {next}
    </AuthCard>
  )
}

const VerifyEmail = () => {
  const { hash } = useLocation()
  const token = /^#token=([0-9a-f]{64})$/i.exec(hash)?.[1] || ""
  // a different link opened in the same tab starts over
  return <VerifyToken key={token} token={token} />
}

export default VerifyEmail
