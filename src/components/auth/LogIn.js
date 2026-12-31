import React, {useRef,useState} from 'react'
import RegisterForm from "./RegisterForm"
import { Form, Input, TextArea, Button, Select, Card, Grid } from 'semantic-ui-react'
import {Mail, LockKeyhole} from "lucide-react"
import {useAuth} from "../../contexts/AuthContext"
import SignUp from "./SignUp"
import ForgotPassword from "./ForgotPassword"
import {Link, useNavigate} from "react-router-dom"
import MainPage from "../MainPage"
import "../../styles/responsiveForms.css"

function LogIn() {

  /**TODO: Add onFocus and onBlur in the input component;
   * so that you could use their attributes to make the 
   * app better.
   */
  // https://reflectoring.io/build-responsive-web-apps-with-springboot-and-react-tutorial/#:~:text=In%20this%20article%2C%20we'll,with%20a%20React%20frontend%20application.

  const [emailRef, setEmailRef] = React.useState("");
  const [passwordRef, setPasswordRef] = React.useState("");
  const {login} = useAuth();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // const device=useRef("ui container center aligned")
  const headerString = useRef("ui dividing header text-center mb-4")
  // const formWidth=useRef()
  // const formHeight=useRef()
  // console.log(window.innerWidth,window.innerHeight)
  const l = useRef("myLocation");

  async function handleSubmit (e) {
    // Preventing the form to be submitted before the
    // following code is successful, because we
    // only submit the form only after the 
    // data has been loaded to the database.
    e.preventDefault()
    try {
      setError("");
      setLoading(true);
      await login(emailRef, passwordRef);
      setLoading(false)
      navigate("/mainpage");
    } catch {
      setError("Failed to log in");
      setLoading(false)
    }
  }

  const handleChangeEmail = (e) => {
    e.preventDefault()
    setEmailRef(e.target.value)
    // console.log("emailIs",e.target.value, "")
  }

  const handleChangePassword = (e) => {
    e.preventDefault()
    setPasswordRef(e.target.value)
  }

  return (
    <div id="loginId" className="login-page-shell">
      <Grid
        className="responsive-form-page login-page"
        textAlign = "center"
        verticalAlign = 'middle'
        >
        <Grid.Row centered>
          <Grid.Column width={16}>
            <Card className="responsive-form-card">
              <div>
                <Form 
                  size = "big"
                  key = "big"
                  onSubmit = {handleSubmit}>
                  <h2 className = {headerString.current}> Log In</h2>
                  <Form.Group>
                    <Form.Field width = {16}>
                      <label htmlFor="login-email">Email</label>
                      <div className="auth-input-with-icon">
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="Enter Email..."
                          value={emailRef}
                          onChange={handleChangeEmail}
                          required
                        />
                        <Mail className="auth-input-icon" size={18} aria-hidden="true" />
                      </div>
                    </Form.Field>
                  </Form.Group>
                  <Form.Field>
                    <label htmlFor="login-password">password</label>
                    <div className="auth-input-with-icon">
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="Ennter Password..."
                        value={passwordRef}
                        onChange={handleChangePassword}
                        required
                      />
                      <LockKeyhole className="auth-input-icon" size={18} aria-hidden="true" />
                    </div>
                  </Form.Field>
                    <Button
                      className = "w-100 login-submit-button"
                      disabled = {loading}
                      size = "big"
                      type = "submit">Login</Button>
                    <div className = "w-100 text-center mt-2">
                      <Link to = "/forgot-password" element = {<ForgotPassword/>}>
                        Forgot Password?
                      </Link>
                    </div>
                </Form>
              </div>
            </Card>
            <div className = "w-100 text-center mt-2">
              Need a account? <Link to = "/signup" element = {<SignUp l = {l.current}/>}>Sign Up</Link>
            </div>
          </Grid.Column>
        </Grid.Row>
      </Grid>
    </div>
  )
}

export default LogIn