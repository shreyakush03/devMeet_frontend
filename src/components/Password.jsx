import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { addUser } from '../utils/userSlice'
import { reconnectSocket } from '../utils/socket'
import { isStrongPassword, PASSWORD_RULE } from '../utils/password'
import AuthCard from './AuthCard'
import Spinner from './Spinner'

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" }

const PasswordForm = ({ user }) => {
  const dispatch = useDispatch();
  // false means a Google-only account that has no password yet
  const hasPassword = user.hasPassword !== false
  const [form, setForm] = useState(EMPTY)
  const [show, setShow] = useState(false)
  const [error, setError] = useState("")
  const [currentError, setCurrentError] = useState("")
  const [success, setSuccess] = useState("") // kept as text: hasPassword changes on success
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const currentInput = useRef(null)
  const successMessage = useRef(null)

  // the form is gone by now, so focus moves to the message, which also reads it out
  useEffect(() => {
    if (success) successMessage.current?.focus();
  }, [success]);

  const validate = () => {
    if (hasPassword && !form.currentPassword) return "Enter your current password";
    if (!isStrongPassword(form.newPassword)) return PASSWORD_RULE;
    if (hasPassword && form.newPassword === form.currentPassword) return "New password must be different from the current one";
    if (form.newPassword !== form.confirmPassword) return "Passwords do not match";
    return "";
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    setCurrentError("");
    const problem = validate();
    setError(problem);
    if (problem) return;

    busy.current = true;
    setPending(true);
    try {
      const body = { newPassword: form.newPassword };
      if (hasPassword) body.currentPassword = form.currentPassword;
      const res = await axios.patch(BASE_URL + "/profile/password", body, { withCredentials: true, timeout: 30000 });
      setForm(EMPTY);
      setSuccess(hasPassword
        ? "Password changed. You've been logged out on other devices."
        : "Password set. You can now also log in with your email.");
      dispatch(addUser({ ...user, ...res.data.user })); // the answer has no sprint record
      reconnectSocket();
    } catch (err) {
      if (err.response?.data?.code === "CURRENT_PASSWORD_WRONG") {
        setCurrentError(getErrorMessage(err));
        currentInput.current?.focus();
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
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
      autoCapitalize="none"
      spellCheck={false}
      required
      className={`input w-full ${props.className || ""}`}
      value={form[name]}
      onChange={(e) => {
        setForm({ ...form, [name]: e.target.value })
        if (name === "currentPassword") setCurrentError("")
      }} />
  )

  if (success) {
    return (
      <AuthCard title="Password">
        <p ref={successMessage} tabIndex={-1} role="status" className="text-success text-center">{success}</p>
        <p className="text-center"><Link to="/profile" className="link link-primary">Back to profile</Link></p>
      </AuthCard>
    )
  }

  return (
    <div className="flex items-center justify-center my-10">
      <form onSubmit={handleSubmit} noValidate className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">{hasPassword ? "Change password" : "Set a password"}</h2>
          {!hasPassword && <p className="text-sm text-center">You sign in with Google. Setting a password also lets you log in with your email.</p>}
          {/* tells password managers which account this password belongs to */}
          <input type="email" autoComplete="username" value={user.emailId || ""} readOnly hidden />
          {hasPassword && (
            <fieldset className="fieldset">
              <legend className="fieldset-legend">Current password</legend>
              {renderInput("currentPassword", "Current password", {
                ref: currentInput,
                autoComplete: "current-password",
                className: currentError ? "input-error" : "",
                "aria-invalid": Boolean(currentError),
                "aria-describedby": currentError ? "current-password-error" : undefined,
              })}
              {currentError && <p id="current-password-error" role="alert" className="label whitespace-normal break-words text-error">{currentError}</p>}
            </fieldset>
          )}
          <fieldset className="fieldset">
            <legend className="fieldset-legend">New password</legend>
            {renderInput("newPassword", "New password", { autoComplete: "new-password", "aria-describedby": "password-rule" })}
            <p id="password-rule" className="label whitespace-normal">{PASSWORD_RULE}</p>
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Confirm new password</legend>
            {renderInput("confirmPassword", "Confirm new password", { autoComplete: "new-password" })}
          </fieldset>
          <label className="label">
            <input type="checkbox" className="checkbox checkbox-sm" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Show passwords
          </label>
          {error && <p role="alert" className="text-error font-semibold text-center text-sm break-words">{error}</p>}
          <div className="card-actions justify-center my-3">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Saving..." : hasPassword ? "Change password" : "Set password"}
            </button>
          </div>
          <p className="text-center"><Link to="/profile" className="link link-primary">Back to profile</Link></p>
        </div>
      </form>
    </div>
  )
}

const Password = () => {
  const user = useSelector((store) => store.user)
  return user ? <PasswordForm key={user._id} user={user} /> : <Spinner />
}

export default Password
