import React, {useState} from "react"
import {useAuth} from "../../contexts/AuthContext"
import {Link, useNavigate} from "react-router-dom"
import {Button, Card, Form, Grid} from "semantic-ui-react"
import db from "../../firebase/firestore"
import realtimeDB from "../../firebase/realtimeDatabase"
import "../../styles/responsiveForms.css"

function SignUp() {
  const [firstname, setFirstname] = useState("")
  const [lastname, setLastname] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [accountCreated, setAccountCreated] = useState(false)
  const {signup} = useAuth()
  const navigate = useNavigate()
  
  async function handleSubmit(e) {
    e.preventDefault()

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setError("")
    setLoading(true)
    let accountWasCreated = false
    try {
      const credential = await signup(email, password)
      accountWasCreated = true
      setAccountCreated(true)

      if (!credential?.user?.uid) {
        throw new Error("Account was created, but the profile ID is unavailable.")
      }

      const userId = credential.user.uid
      const profileImage = "https://firebasestorage.googleapis.com/v0/b/thejournal-d14eb.appspot.com/o/storage_of_me%2Fprofile_images%2F1e87a7f1-aced-4dce-a853-fb163ef52b24.jpg?alt=media&token=0bdb1342-01a9-467e-964b-2007ab2dccbc"
      const profileData = {
        firstName: firstname,
        lastName: lastname,
        firstname,
        lastname,
        email,
        profileImage,
        profile_image: profileImage,
        profile_image_uri: profileImage,
        temporary_user_id: userId,
        real_user_id: userId,
        time: new Date().toLocaleDateString("en-us", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
        message: `${firstname} welcome to Notebook ^,^!`,
      }

      await Promise.all([
        db.collection("users").doc(userId).set(profileData),
        realtimeDB.ref(userId).set(profileData),
      ])
      navigate("/mainpage")
    } catch {
      setError(accountWasCreated
        ? "Your account was created, but we couldn't save your profile. Please log in or contact support before trying to sign up again."
        : "Failed to create an account. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    switch (e.target.name) {
      case "firstname":
        setFirstname(e.target.value)
        break
      case "lastname":
        setLastname(e.target.value)
        break
      case "email":
        setEmail(e.target.value)
        break
      case "password":
        setPassword(e.target.value)
        break
      case "confirm_password":
        setConfirmPassword(e.target.value)
        break
      default:
        break
    }
  }

  return (
    <Grid textAlign="center" verticalAlign="middle" className="responsive-form-page">
      <Grid.Row>
        <Grid.Column width={16}>
          <Card className="responsive-form-card">
            <Form size="big" onSubmit={handleSubmit}>
              <h2 className="text-center mb-4">Sign Up</h2>
              {error && <div role="alert" className="ui negative message">{error}</div>}
              <Form.Field id="first-name">
                <Form.Input
                  name="firstname"
                  type="text"
                  label="Firstname"
                  placeholder="Enter Firstname..."
                  icon="user"
                  onChange={handleChange}
                  value={firstname}
                  required
                />
              </Form.Field>
              <Form.Field id="last-name">
                <Form.Input
                  name="lastname"
                  type="text"
                  label="Lastname"
                  placeholder="Enter Lastname..."
                  icon="user"
                  onChange={handleChange}
                  value={lastname}
                  required
                />
              </Form.Field>
              <Form.Field id="email">
                <Form.Input
                  name="email"
                  type="email"
                  label="Email"
                  placeholder="Enter Email..."
                  icon="envelope"
                  onChange={handleChange}
                  value={email}
                  required
                />
              </Form.Field>
              <Form.Field id="password">
                <Form.Input
                  name="password"
                  type="password"
                  label="Enter Password"
                  placeholder="Enter Password..."
                  icon="lock"
                  onChange={handleChange}
                  value={password}
                  required
                />
              </Form.Field>
              <Form.Field id="password-confirm">
                <Form.Input
                  name="confirm_password"
                  type="password"
                  label="Confirm Password"
                  placeholder="Confirm Password..."
                  icon="lock"
                  onChange={handleChange}
                  value={confirmPassword}
                  required
                />
              </Form.Field>
              <Button
                disabled={loading || accountCreated}
                className="w-100"
                color="blue"
                size="big"
                type="submit"
              >
                Sign Up
              </Button>
            </Form>
          </Card>
        </Grid.Column>
      </Grid.Row>
      <div className="w-100 text-center mt-2">
        Already have an account? <Link to="/login">Log In</Link>
      </div>
    </Grid>
  )
}

export default SignUp