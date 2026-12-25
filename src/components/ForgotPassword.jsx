import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Link, useLocation } from 'react-router-dom'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import AuthCard from './AuthCard'

const ForgotPassword = () => {
  // whatever was typed on the login page
  const [emailId, setEmailId] = useState(useLocation().state?.emailId || "")
  const [error, setError] = useState("")
  const [sent, setSent] = useState("") // the server's answer
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const sentMessage = useRef(null)

  // the form is gone by now, so focus moves to the message, which also reads it out
  useEffect(() => {
    if (sent) sentMessage.current?.focus();
  }, [sent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const res = await axios.post(BASE_URL + "/password/forgot", { emailId: emailId.trim() }, { withCredentials: true, timeout: 30000 });
      setSent(res.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const backToLogin = <p className="text-center"><Link to="/login" className="link link-primary">Back to login</Link></p>

  if (sent) {
    return (
      <AuthCard title="Check your email">
        <p ref={sentMessage} tabIndex={-1} role="status" className="text-center">{sent}</p>
        <p className="text-center text-sm">Check your spam folder too. The link works for 1 hour. Wait 5 minutes before asking again.</p>
        {backToLogin}
      </AuthCard>
    )
  }

  return (
    <div className="flex items-center justify-center my-10">
      <form onSubmit={handleSubmit} className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">Forgot password</h2>
          <p className="text-sm text-center">Enter your email address and we&apos;ll send you a link to reset your password.</p>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Email Id</legend>
            <input
              type="email"
              className="input w-full"
              aria-label="Email Id"
              autoComplete="email"
              required
              value={emailId}
              onChange={(e) => setEmailId(e.target.value)} />
          </fieldset>
          {error && <p role="alert" className="text-error font-semibold text-center text-sm break-words">{error}</p>}
          <div className="card-actions justify-center my-3">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Sending..." : "Send link"}
            </button>
          </div>
          {backToLogin}
        </div>
      </form>
    </div>
  )
}

export default ForgotPassword
