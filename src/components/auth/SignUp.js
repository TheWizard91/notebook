import React, {useState} from "react"
import {useAuth} from "../../contexts/AuthContext"
import {Link, useNavigate} from "react-router-dom"
import {Button, Card, Form, Grid, Input} from "semantic-ui-react"
import {LockKeyhole, Mail, UserRound} from "lucide-react"
import db from "../../firebase/firestore"
import realtimeDB from "../../firebase/realtimeDatabase"
import storage from "../../firebase/Storage"
import "../../styles/responsiveForms.css"

const defaultProfileImages = [
  "alexas_fotos-ai-generated-8961693_1920.png",
  "aristal-ai-generated-8529788_1920.jpg",
  "desiignhoud-ai-generated-8229330_1920.jpg",
  "mohamed_hassan-ai-generated-7913667_1920.jpg",
  "ray_shrewsberry-ai-generated-8760291_1920.jpg",
  "tommyvideo-ai-generated-7734382_1920.jpg",
  "tommyvideo-ai-generated-7747171_1920.jpg",
]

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
      const profileImageName = defaultProfileImages[
        Math.floor(Math.random() * defaultProfileImages.length)
      ]
      const defaultImageUrl = `${process.env.PUBLIC_URL}/default-images/${profileImageName}`
      const imageResponse = await fetch(defaultImageUrl)
      if (!imageResponse.ok) {
        throw new Error("The default profile image could not be loaded.")
      }

      const imageBlob = await imageResponse.blob()
      const imageRef = storage.ref().child(`${userId}/profile_image/${profileImageName}`)
      await imageRef.put(imageBlob, {contentType: imageBlob.type})
      const profileImage = await imageRef.getDownloadURL()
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
        realtimeDB.ref(userId).set({...profileData, messageRead: false}),
      ])
      navigate("/mainpage")
    } catch {
      setError(accountWasCreated
        ? "Your account was created, but we couldn't finish saving your profile and image. Please log in or contact support before trying to sign up again."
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
    <div className="signup-page-shell">
      <Grid
        textAlign="center"
        verticalAlign="middle"
        className="responsive-form-page signup-page"
      >
        <Grid.Row>
          <Grid.Column width={16}>
            <Card className="responsive-form-card">
              <Form size="big" onSubmit={handleSubmit}>
                <h2 className="ui dividing header text-center mb-4">Sign Up</h2>
                {error && <div role="alert" className="ui negative message">{error}</div>}
                <Form.Field id="first-name">
                  <label htmlFor="signup-firstname">Firstname</label>
                  <div className="auth-input-with-icon">
                    <Input
                      id="signup-firstname"
                      name="firstname"
                      type="text"
                      placeholder="Enter Firstname..."
                      onChange={handleChange}
                      value={firstname}
                      required
                    />
                    <UserRound className="auth-input-icon" size={18} aria-hidden="true" />
                  </div>
                </Form.Field>
                <Form.Field id="last-name">
                  <label htmlFor="signup-lastname">Lastname</label>
                  <div className="auth-input-with-icon">
                    <Input
                      id="signup-lastname"
                      name="lastname"
                      type="text"
                      placeholder="Enter Lastname..."
                      onChange={handleChange}
                      value={lastname}
                      required
                    />
                    <UserRound className="auth-input-icon" size={18} aria-hidden="true" />
                  </div>
                </Form.Field>
                <Form.Field id="email">
                  <label htmlFor="signup-email">Email</label>
                  <div className="auth-input-with-icon">
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      placeholder="Enter Email..."
                      onChange={handleChange}
                      value={email}
                      required
                    />
                    <Mail className="auth-input-icon" size={18} aria-hidden="true" />
                  </div>
                </Form.Field>
                <Form.Field id="password">
                  <label htmlFor="signup-password">Enter Password</label>
                  <div className="auth-input-with-icon">
                    <Input
                      id="signup-password"
                      name="password"
                      type="password"
                      placeholder="Enter Password..."
                      onChange={handleChange}
                      value={password}
                      required
                    />
                    <LockKeyhole className="auth-input-icon" size={18} aria-hidden="true" />
                  </div>
                </Form.Field>
                <Form.Field id="password-confirm">
                  <label htmlFor="signup-confirm-password">Confirm Password</label>
                  <div className="auth-input-with-icon">
                    <Input
                      id="signup-confirm-password"
                      name="confirm_password"
                      type="password"
                      placeholder="Confirm Password..."
                      onChange={handleChange}
                      value={confirmPassword}
                      required
                    />
                    <LockKeyhole className="auth-input-icon" size={18} aria-hidden="true" />
                  </div>
                </Form.Field>
                <Button
                  disabled={loading || accountCreated}
                  className="w-100 signup-submit-button"
                  size="big"
                  type="submit"
                >
                  Sign Up
                </Button>
              </Form>
            </Card>
            <div className="w-100 text-center mt-2">
              Already have an account? <Link to="/login">Log In</Link>
            </div>
          </Grid.Column>
        </Grid.Row>
      </Grid>
    </div>
  )
}

export default SignUp