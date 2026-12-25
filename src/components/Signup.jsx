import { useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { useCompleteLogin } from '../utils/useCompleteLogin'
import { useUsernameAvailability } from '../utils/useUsernameAvailability'
import { USERNAME_PATTERN, USERNAME_RULE } from '../utils/username'
import { isStrongPassword, PASSWORD_RULE } from '../utils/password'
import { getAgeProblem } from '../utils/age'
import UsernameField from './UsernameField'
import GoogleButton from './GoogleButton'

const fields = [
  { name: "firstName", label: "First Name", type: "text", autoComplete: "given-name", maxLength: 30 },
  { name: "lastName", label: "Last Name", type: "text", autoComplete: "family-name", maxLength: 30 },
  { name: "emailId", label: "Email Id", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
]

// same rules as the backend (validator.isEmail)
const validate = ({ firstName, lastName, username, age, emailId, password }) => {
  if (!firstName || !lastName) return "Enter your first and last name";
  if (!USERNAME_PATTERN.test(username)) return USERNAME_RULE;
  const ageProblem = getAgeProblem(age);
  if (ageProblem) return ageProblem;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailId)) return "Enter a valid email";
  if (!isStrongPassword(password)) return PASSWORD_RULE;
  return "";
}

const Signup = () => {
  const [form, setForm] = useState({ firstName: "", lastName: "", username: "", age: "", emailId: "", password: "" })
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const navigate = useNavigate();
  const completeLogin = useCompleteLogin();
  const availability = useUsernameAvailability(form.username);

  const handleSignup = async (e) => {
    e.preventDefault();
    const data = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      username: form.username,
      age: form.age.trim(),
      emailId: form.emailId.trim().toLowerCase(),
      password: form.password,
    };
    const problem = validate(data);
    setError(problem);
    if (problem) return;

    setPending(true);
    try {
      const res = await axios.post(BASE_URL + "/signup", { ...data, age: Number(data.age) }, { withCredentials: true, timeout: 30000 });
      if (res.data?.verificationRequired) {
        // the account can't be used until the emailed link is opened
        navigate("/check-email", { state: { emailId: data.emailId } });
        return;
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(false);
      return;
    }

    try {
      const res = await axios.post(BASE_URL + "/login", { emailId: data.emailId, password: data.password }, { withCredentials: true, timeout: 30000 });
      completeLogin(res.data);
    } catch {
      // the account exists, so signing up again would not help
      navigate("/login", { state: { notice: "Account created, please log in" } });
    }
  }

  const renderField = ({ name, label, ...inputProps }) => (
    <fieldset key={name} className="fieldset">
      <legend className="fieldset-legend">{label}</legend>
      <input
        {...inputProps}
        name={name}
        aria-label={label}
        className="input w-full"
        value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
    </fieldset>
  )

  return (
    <div className="flex items-center justify-center my-10">
      <form onSubmit={handleSignup} noValidate className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">Sign up</h2>
          {fields.slice(0, 2).map(renderField)}
          <UsernameField
            value={form.username}
            onChange={(username) => setForm((current) => ({ ...current, username }))}
            hint={availability && (
              <p className={`label whitespace-normal ${availability.available ? "text-success" : "text-error"}`}>
                {availability.message}
              </p>
            )} />
          {renderField({ name: "age", label: "Age", type: "text", inputMode: "numeric", required: true })}
          {fields.slice(2).map(renderField)}
          {error && <p role="alert" className="text-error font-semibold text-center text-sm">{error}</p>}
          <div className="card-actions justify-center my-3">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Creating account..." : "Sign up"}
            </button>
          </div>
          <GoogleButton />
          <p className="text-center">Already have an account? <Link to="/login" className="link link-primary">Login</Link></p>
        </div>
      </form>
    </div>
  )
}

export default Signup
