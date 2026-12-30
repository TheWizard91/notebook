import React from "react"
import {BrowserRouter as Router, Route, Routes} from "react-router-dom"
import {Container, Segment} from "semantic-ui-react"
import "semantic-ui-css/semantic.min.css"
import {AuthProvider} from "./contexts/AuthContext"
import Dashboard from "./components/profile/Dashboard"
import ForgotPassword from "./components/auth/ForgotPassword"
import ImageUploader from "./components/images/ImageUploader"
import Images from "./components/images/Images"
import LogIn from "./components/auth/LogIn"
import MainPage from "./components/MainPage"
import New from "./components/New"
import Note from "./components/notes/Note"
import NotificationsPage from "./components/notifications/NotificationsPage"
import PrivateRoute from "./components/auth/PrivateRoute"
import SignUp from "./components/auth/SignUp"
import UpdateProfile from "./components/profile/UpdateProfile"

function App() {
  return (
    <Router basename={process.env.PUBLIC_URL}>
      <AuthProvider>
        <Segment className="notebook-app-shell">
          <Container className="notebook-app-container">
            <Routes>
              <Route path="/login" element={<LogIn />} />
              <Route element={<PrivateRoute />}>
                <Route path="/" element={<MainPage />} />
                <Route path="/mainpage" element={<MainPage />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/update-profile" element={<UpdateProfile />} />
              </Route>
              <Route path="/signup" element={<SignUp />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/note" element={<Note />} />
              <Route path="/new" element={<New />} />
              <Route path="/notifications-page" element={<NotificationsPage />} />
              <Route path="/images" element={<Images />} />
              <Route path="/image-uploader" element={<ImageUploader />} />
            </Routes>
          </Container>
        </Segment>
      </AuthProvider>
    </Router>
  )
}

export default App
