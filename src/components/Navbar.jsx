import axios from 'axios'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { clearSession } from '../utils/clearSession'
import { getAgeGate } from '../utils/age'
import Avatar from './Avatar'
import Notifications from './Notifications'

const links = [
  { to: "/profile", label: "Profile" },
  { to: "/projects", label: "My Projects" },
  { to: "/requests", label: "Requests" },
  { to: "/connections", label: "Connections" },
  { to: "/sprints", label: "Sprints" },
]

// DaisyUI dropdowns stay open while focused
const closeMenu = () => document.activeElement?.blur()

const Navbar = () => {
  const user = useSelector((store) => store.user) //it will get user from the store
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [error, setError] = useState("")

  const handleLogout = async () => {
    closeMenu();
    setError("");
    try {
      await axios.post(BASE_URL + "/logout", {}, { withCredentials: true, timeout: 30000 });
      // clearing data from redux store
      clearSession(dispatch)
      navigate("/login")
    } catch (err) {
      setError("Logout failed: " + getErrorMessage(err))
    }
  }

  return (
    <>
      <div className="navbar bg-base-300 shadow-sm">
        <div className="flex-1">
          <Link to="/" className="btn btn-ghost text-xl">DevMeet</Link>
        </div>
        {user && (<div className="flex items-center gap-2">
          <span className="hidden sm:inline">Welcome, {user.firstName}</span>
          {/* its requests are refused until the age is settled */}
          {!getAgeGate(user) && <Notifications onNavigate={closeMenu} />}

          <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" aria-label="Open menu" className="btn btn-ghost btn-circle mr-2 sm:mr-6">
              <Avatar user={user} className="w-10 h-10" />
            </div>
            <ul
              tabIndex={0}
              className="menu menu-sm dropdown-content bg-base-100 rounded-box z-10 mt-3 w-52 p-2 shadow">
              {links.map(({ to, label }) => (
                <li key={to}><Link to={to} onClick={closeMenu}>{label}</Link></li>
              ))}
              <li><Link to="/password" onClick={closeMenu}>{user.hasPassword === false ? "Set a password" : "Change password"}</Link></li>
              <li><button type="button" onClick={handleLogout}>Logout</button></li>
            </ul>
          </div>
        </div>)}
      </div>
      {user && error && (
        <div role="alert" className="alert alert-error rounded-none">
          <span>{error}</span>
          <button className="btn btn-sm" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
    </>
  )
}

export default Navbar
