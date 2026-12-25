import { useRef, useState } from 'react'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { addUser } from '../utils/userSlice'
import { getAgeProblem, MIN_AGE, UNDER_AGE_MESSAGE } from '../utils/age'
import AuthCard from './AuthCard'

// saving the age updates the stored user, and Body then shows the page asked for
const AgeForm = ({ user }) => {
  const dispatch = useDispatch();
  const [age, setAge] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const busy = useRef(false)

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    const problem = getAgeProblem(age);
    setError(problem);
    if (problem) return;

    busy.current = true;
    setPending(true);
    try {
      const res = await axios.patch(BASE_URL + "/profile/edit", { age: Number(age) }, { withCredentials: true, timeout: 30000 });
      dispatch(addUser({ ...user, ...res.data.info })); // keeps what the answer lacks
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <div className="flex items-center justify-center my-10">
      <form onSubmit={handleSubmit} noValidate className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">How old are you?</h2>
          <p id="age-reason" className="text-sm text-center">DevMeet is for people {MIN_AGE} and older.</p>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Age</legend>
            <input
              type="text"
              inputMode="numeric"
              name="age"
              className={`input w-full ${error ? "input-error" : ""}`}
              aria-label="Age"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "age-reason age-error" : "age-reason"}
              required
              value={age}
              onChange={(e) => setAge(e.target.value)} />
          </fieldset>
          {error && <p id="age-error" role="alert" className="text-error font-semibold text-center text-sm break-words">{error}</p>}
          <div className="card-actions justify-center my-3">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Saving..." : "Continue"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

// shown in place of a page until the signed in user's age allows it
const AgeGate = ({ reason, user }) => {
  if (reason === "missing") return <AgeForm key={user._id} user={user} />
  return (
    <AuthCard title="Age limit">
      <p role="alert" className="text-center">{UNDER_AGE_MESSAGE}</p>
    </AuthCard>
  )
}

export default AgeGate
