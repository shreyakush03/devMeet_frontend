import { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { Link } from 'react-router-dom'
import UserCard from './UserCard'
import Spinner from './Spinner'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { addUser } from '../utils/userSlice'
import { USERNAME_PATTERN, USERNAME_RULE } from '../utils/username'
import UsernameField from './UsernameField'
import { getAgeProblem } from '../utils/age'
import PhotoControl from './PhotoControl'
import { getPhotoChangeCount } from '../utils/photo'

// mounted only once the user is known, so the fields start from real values
const ProfileForm = ({ user }) => {
  const dispatch = useDispatch();
  const store = useStore();
  const [firstName, setFirstName] = useState(user.firstName || "")
  const [lastName, setLastName] = useState(user.lastName || "")
  const [username, setUsername] = useState(user.username || "")
  const [gender, setGender] = useState(user.gender || "")
  const [about, setAbout] = useState(user.about || "")
  const [age, setAge] = useState(String(user.age ?? ""))
  const [skills, setSkills] = useState((user.skills || []).join(", "))
  const [error, setError] = useState("")
  const [toast, setToast] = useState("")
  const [pending, setPending] = useState(false)
  const [sprintRecord, setSprintRecord] = useState(user.sprintRecord)

  // fetched again: the user from a login has none, and it changes as sprints end
  useEffect(() => {
    let ignore = false;
    axios.get(BASE_URL + "/profile/view", { withCredentials: true, timeout: 30000 })
      .then((res) => { if (!ignore && res.data?.sprintRecord) setSprintRecord(res.data.sprintRecord); })
      .catch(() => {}); // the preview just keeps what it has
    return () => { ignore = true; };
  }, []);

  const skillList = skills.split(",").map((skill) => skill.trim()).filter(Boolean)
  const text = {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    about: about.trim(),
  }

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setToast("");
    if (!text.firstName) {
      setError("First name is required");
      return;
    }
    if (username && !USERNAME_PATTERN.test(username)) {
      setError(USERNAME_RULE);
      return;
    }
    const ageProblem = getAgeProblem(age);
    if (ageProblem) {
      setError(ageProblem);
      return;
    }
    setPending(true);
    try {
      // the server rejects the whole request if any other key is present
      const body = { ...text, age: Number(age), skills: skillList };
      if (gender) body.gender = gender; // the server rejects an empty string
      if (username) body.username = username; // same here
      const photoChanges = getPhotoChangeCount();
      const res = await axios.patch(BASE_URL + "/profile/edit", body, { withCredentials: true, timeout: 30000 });
      let saved = res.data.info;
      // a photo changed while saving is newer than the one in this answer
      const current = store.getState().user;
      if (current && photoChanges !== getPhotoChangeCount()) saved = { ...saved, photoUrl: current.photoUrl };
      dispatch(addUser(saved));
      setUsername(res.data.info.username || ""); // a cleared field shows the saved name again
      setToast("Profile saved");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col md:flex-row items-center md:items-start justify-center gap-6 my-10">
      <form onSubmit={handleSave} className="card card-border bg-base-300 w-full max-w-96">
        <div className="card-body">
          <h2 className="card-title justify-center">Edit Profile</h2>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">First Name</legend>
            <input
              type="text"
              className="input w-full"
              aria-label="First Name"
              required
              maxLength={30}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)} />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Last Name</legend>
            <input
              type="text"
              className="input w-full"
              aria-label="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)} />
          </fieldset>
          <UsernameField
            value={username}
            onChange={setUsername}
            hint={!user.username && <p className="label whitespace-normal text-warning">Choose a username so others can recognise you.</p>} />
          <PhotoControl user={user} onStart={() => setToast("")} onDone={setToast} />
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Age</legend>
            <input
              type="text"
              inputMode="numeric"
              className="input w-full"
              aria-label="Age"
              aria-required="true"
              value={age}
              onChange={(e) => setAge(e.target.value)} />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Gender</legend>
            <select
              className="select w-full"
              aria-label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}>
              {/* a saved gender cannot be cleared through the API */}
              <option value="" disabled={Boolean(user.gender)}>Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="others">Others</option>
            </select>
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">About</legend>
            <textarea
              className="textarea w-full"
              aria-label="About"
              value={about}
              onChange={(e) => setAbout(e.target.value)} />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Skills (comma separated)</legend>
            <input
              type="text"
              className="input w-full"
              aria-label="Skills"
              value={skills}
              onChange={(e) => setSkills(e.target.value)} />
          </fieldset>
          {error && <p role="alert" className="text-error font-semibold text-center text-sm">{error}</p>}
          <div className="card-actions justify-center my-3">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Saving..." : "Save"}
            </button>
          </div>
          <p className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            <Link to="/password" className="link link-primary">{user.hasPassword === false ? "Set a password" : "Change password"}</Link>
            <Link to="/blocked" className="link link-primary">Blocked users</Link>
          </p>
        </div>
      </form>
      <UserCard
        user={{ ...user, ...text, username: username || user.username, gender, age, skills: skillList, sprintRecord }} />
      {toast && (
        <div className="toast toast-top toast-center z-10">
          <div role="status" className="alert alert-success">{toast}</div>
        </div>
      )}
    </div>
  )
}

const Profile = () => {
  const user = useSelector((store) => store.user)
  return user ? <ProfileForm key={user._id} user={user} /> : <Spinner />
}

export default Profile
