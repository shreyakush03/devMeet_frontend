import { BrowserRouter, Route, Routes } from "react-router-dom"
import Body from "./components/Body";
import Login from "./components/Login";
import Profile from "./components/Profile"
import Password from "./components/Password";
import Signup from "./components/Signup";
import Requests from "./components/Requests";
import Connections from "./components/Connections";
import CheckEmail from "./components/CheckEmail";
import VerifyEmail from "./components/VerifyEmail";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";
import { Provider } from "react-redux";
import appStore from "./utils/appStore";
import Feed from "./components/Feed";
import MyProjects from "./components/MyProjects";
import Sprints from "./components/Sprints";
import NewSprint from "./components/NewSprint";
import SprintDetail from "./components/SprintDetail";
import Chat from "./components/Chat";
import BlockedUsers from "./components/BlockedUsers";
function App() {

  return (
    <>
      <Provider store={appStore}>
        <BrowserRouter basename = "/"> 
          <Routes>
            <Route path="/" element={<Body />}>
              <Route path="/" element={<Feed />} />
              <Route path="/login" element={<Login />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/password" element={<Password />} />
              <Route path="/blocked" element={<BlockedUsers />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/requests" element={<Requests />} />
              <Route path="/connections" element={<Connections />} />
              <Route path="/chat/:userId" element={<Chat />} />
              <Route path="/projects" element={<MyProjects />} />
              <Route path="/sprints" element={<Sprints />} />
              <Route path="/sprints/new" element={<NewSprint />} />
              <Route path="/sprints/:id" element={<SprintDetail />} />
              <Route path="/check-email" element={<CheckEmail />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </Provider>
    </>
  )
}

export default App
