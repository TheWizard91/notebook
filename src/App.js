import React from "react"
import {BrowserRouter as Router, Route, Routes} from "react-router-dom"
import {Container, Segment} from "semantic-ui-react"
import "semantic-ui-css/semantic.min.css"
import {AuthProvider} from "./contexts/AuthContext"
import Dashboard from "./components/Dashboard"
import ForgotPassword from "./components/ForgotPassword"
import ImageUploader from "./components/ImageUploader"
import Images from "./components/Images"
import LogIn from "./components/LogIn"
import MainPage from "./components/MainPage"
import New from "./components/New"
import Note from "./components/Note"
import NotificationsPage from "./components/NotificationsPage"
import PrivateRoute from "./components/PrivateRoute"
import SignUp from "./components/SignUp"
import UpdateProfile from "./components/UpdateProfile"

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
