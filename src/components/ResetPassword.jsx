import { useRef, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { clearSession } from '../utils/clearSession'
import { isStrongPassword, PASSWORD_RULE } from '../utils/password'
import AuthCard from './AuthCard'

const EMPTY = { newPassword: "", confirmPassword: "" }

// keeps the router's history state and drops only the #token=... part
const removeTokenFromAddressBar = () =>
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)

const InvalidLink = () => {
  const user = useSelector((store) => store.user)
  return (
    <AuthCard title="Link not valid">
      <p role="alert" className="text-center">This link is invalid or has expired</p>
      {/* /forgot-password is only open to visitors who are signed out */}
      {user
        ? <Link to="/password" className="btn btn-primary">Go to password settings</Link>
        : <Link to="/forgot-password" className="btn btn-primary">Request a new link</Link>}
    </AuthCard>
  )
}

const ResetForm = ({ token }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY)
  const [show, setShow] = useState(false)
  const [error, setError] = useState("")
  const [invalid, setInvalid] = useState(false)
  const [pending, setPending] = useState(false)
  const busy = useRef(false)

  const validate = () => {
    if (!isStrongPassword(form.newPassword)) return PASSWORD_RULE;
    if (form.newPassword !== form.confirmPassword) return "Passwords do not match";
    return "";
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    const problem = validate();
    setError(problem);
    if (problem) return;

    busy.current = true;
    setPending(true);
    try {
      await axios.post(BASE_URL + "/password/reset", { token, newPassword: form.newPassword }, { withCredentials: true, timeout: 30000 });
      // every session of the account has ended. This page is open to everyone,
      // so losing the user here does not redirect before we reach /login
      clearSession(dispatch);
      navigate("/login", { replace: true, state: { notice: "Password changed. Please log in" } });
    } catch (err) {
      if (err.response?.data?.code === "INVALID_LINK") {
        removeTokenFromAddressBar();
        setInvalid(true);
      } else {
        setError(getErrorMessage(err));
      }
      busy.current = false;
      setPending(false);
    }
  }

  const renderInput = (name, label, props) => (
    <input
      {...props}
      type={show ? "text" : "password"}
      name={name}
      aria-label={label}
      autoComplete="new-password"
      autoCapitalize="none"
      spellCheck={false}
      required
      className="input w-full"
      value={form[name]}
      onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
  )

  if (invalid) return <InvalidLink />

  return (
    <div className="flex items-center justify-center my-10">
      <form onSubmit={handleSubmit} noValidate className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">Reset password</h2>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">New password</legend>
            {renderInput("newPassword", "New password", { "aria-describedby": "password-rule" })}
            <p id="password-rule" className="label whitespace-normal">{PASSWORD_RULE}</p>
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Confirm new password</legend>
            {renderInput("confirmPassword", "Confirm new password")}
          </fieldset>
          <label className="label">
            <input type="checkbox" className="checkbox checkbox-sm" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Show passwords
          </label>
          {error && <p role="alert" className="text-error font-semibold text-center text-sm break-words">{error}</p>}
          <div className="card-actions justify-center my-3">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Saving..." : "Reset password"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

const ResetPassword = () => {
  const { hash } = useLocation()
  const token = /^#token=([0-9a-f]{64})$/i.exec(hash)?.[1]
  // a different link opened in the same tab starts over
  return token ? <ResetForm key={token} token={token} /> : <InvalidLink />
}

export default ResetPassword
