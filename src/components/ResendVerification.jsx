import { useEffect, useState } from 'react'
import axios from 'axios'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'

const COOLDOWN_MS = 60000
// kept outside the component, so leaving and reopening a page does not skip the wait
const cooldownUntil = new Map()
const secondsLeft = (email) => Math.max(0, Math.ceil(((cooldownUntil.get(email) || 0) - Date.now()) / 1000))

// pass `emailId` when the address is known, otherwise the user is asked for it
const ResendVerification = ({ emailId }) => {
  const [typed, setTyped] = useState("")
  const [status, setStatus] = useState("") // "", "pending" or "sent"
  const [error, setError] = useState("")
  const [tick, setTick] = useState(0)
  const address = (emailId ?? typed).trim().toLowerCase()
  const wait = secondsLeft(address)

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setTick((n) => n + 1), 1000);
    return () => clearTimeout(timer);
  }, [wait, tick]);

  const resend = async (e) => {
    e.preventDefault();
    setStatus("pending");
    setError("");
    try {
      await axios.post(BASE_URL + "/resend-verification", { emailId: address }, { withCredentials: true, timeout: 30000 });
      cooldownUntil.set(address, Date.now() + COOLDOWN_MS);
      setStatus("sent");
    } catch (err) {
      setError(getErrorMessage(err));
      setStatus("");
    }
  }

  const button = (
    <button
      type={emailId ? "button" : "submit"}
      onClick={emailId ? resend : undefined}
      className="btn btn-outline"
      disabled={status === "pending" || wait > 0}>
      {status === "pending" ? "Sending..." : wait > 0 ? `Resend in ${wait}s` : "Resend verification email"}
    </button>
  )

  const messages = (
    <>
      {status === "sent" && <p role="status" className="text-success text-sm text-center">If that account needs verifying, we&apos;ve sent a new link.</p>}
      {error && <p role="alert" className="text-error text-sm text-center break-words">{error}</p>}
    </>
  )

  if (emailId) {
    return <div className="flex flex-col gap-2">{button}{messages}</div>
  }

  return (
    <form onSubmit={resend} className="flex flex-col gap-2">
      <input
        type="email"
        className="input w-full"
        aria-label="Email Id"
        placeholder="Email Id"
        autoComplete="email"
        required
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value)
          setStatus("")
          setError("")
        }} />
      {button}
      {messages}
    </form>
  )
}

export default ResendVerification
