import React, {useEffect, useState} from "react"
import {useAuth} from "../../contexts/AuthContext"
import realtimeDB from "../../firebase/realtimeDatabase"
import {Link, useNavigate} from "react-router-dom"
import {Button, Card, Form, Grid, Header} from "semantic-ui-react"
import db from "../../firebase/firestore"
import "../../styles/responsiveForms.css"
function UpdateProfile() {
  const {currentUser, updateEmail, updatePassword} = useAuth()
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState(currentUser?.email || "")
  const [newPassword, setNewPassword] = useState("")
  const [confirmNewPassword, setConfirmNewPassword] = useState("")
  const [profileImage, setProfileImage] = useState("")
  const navigate = useNavigate()
  const userId = currentUser?.uid

  useEffect(() => {
    if (!userId) {
      return
    }

    let active = true
    realtimeDB.ref(userId).get()
      .then((snapshot) => {
        if (!active || !snapshot.exists()) {
          return
        }

        const userData = snapshot.val()
        setFirstName(userData.firstName || userData.firstname || "")
        setLastName(userData.lastName || userData.lastname || "")
        setEmail(userData.email || currentUser.email || "")
        setProfileImage(userData.profileImage || userData.profile_image || userData.profile_image_uri || "")
      })
      .catch(() => {
        if (active) {
          setError("Failed to load your profile")
        }
      })

    return () => {
      active = false
    }
  }, [userId, currentUser?.email])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmNewPassword) {
      setError("Passwords do not match")
      return
    }
    if (!userId) {
      setError("You must be signed in to update your profile")
      return
    }

    setError("")
    setLoading(true)
    const profileData = {
      firstName,
      lastName,
      firstname: firstName,
      lastname: lastName,
      email,
      profileImage,
      profile_image: profileImage,
      profile_image_uri: profileImage,
      temporary_user_id: userId,
      real_user_id: userId,
    }

    try {
      const updates = [
        db.collection("users").doc(userId).set(profileData, {merge: true}),
        realtimeDB.ref(userId).update(profileData),
      ]
      if (email !== currentUser.email) {
        updates.push(updateEmail(email))
      }
      if (newPassword) {
        updates.push(updatePassword(newPassword))
      }
      await Promise.all(updates)
      navigate("/mainpage")
    } catch {
      setError("Failed to update your profile. Some changes may already have been saved; please check before retrying.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Grid textAlign="center" verticalAlign="middle" className="responsive-form-page">
      <Grid.Row>
        <Grid.Column width={16}>
          <Card className="responsive-form-card">
            <Form onSubmit={handleSubmit}>
              <Header className="text-center mb-4">Update Profile</Header>
              {error && <div role="alert" className="ui negative message">{error}</div>}
              <Form.Input
                id="profile-firstname"
                name="firstname"
                label="Firstname"
                type="text"
                icon="user"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
              <Form.Input
                id="profile-lastname"
                name="lastname"
                label="Lastname"
                type="text"
                icon="user"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
              <Form.Input
                id="profile-email"
                name="email"
                label="Email"
                type="email"
                icon="envelope"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Form.Input
                id="profile-new-password"
                name="new_password"
                label="New password"
                placeholder="Leave blank to keep the current password"
                type="password"
                icon="lock"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Form.Input
                id="profile-confirm-password"
                name="confirm_new_password"
                label="Confirm new password"
                placeholder="Enter the new password again"
                type="password"
                icon="lock"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
              />
              <Button disabled={loading} className="w-100" type="submit" color="blue">
                Update
              </Button>
            </Form>
            <div className="w-100 text-center mt-2">
              <Link to="/mainpage">Cancel</Link>
            </div>
          </Card>
        </Grid.Column>
      </Grid.Row>
    </Grid>
  )
}

export default UpdateProfile