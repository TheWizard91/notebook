import React, {useEffect, useState} from "react"
import {useAuth} from "../../contexts/AuthContext"
import realtimeDB from "../../firebase/realtimeDatabase"
import storage from "../../firebase/Storage"
import {Link, useNavigate} from "react-router-dom"
import {Button, Card, Form, Grid, Header} from "semantic-ui-react"
import db from "../../firebase/firestore"
import "../../styles/responsiveForms.css"

const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024
const SUPPORTED_PROFILE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]

function UpdateProfile() {
  const {currentUser, updateEmail, updatePassword} = useAuth()
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [profileLoaded, setProfileLoaded] = useState(false)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState(currentUser?.email || "")
  const [newPassword, setNewPassword] = useState("")
  const [confirmNewPassword, setConfirmNewPassword] = useState("")
  const [profileImage, setProfileImage] = useState("")
  const [selectedImage, setSelectedImage] = useState(null)
  const [previewUrl, setPreviewUrl] = useState("")
  const [uploadedImageUrl, setUploadedImageUrl] = useState("")
  const navigate = useNavigate()
  const userId = currentUser?.uid

  useEffect(() => {
    if (!previewUrl || !previewUrl.startsWith("blob:")) {
      return
    }

    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    setError("")
    setProfileLoaded(false)
    setFirstName("")
    setLastName("")
    setEmail(currentUser?.email || "")
    setProfileImage("")
    setPreviewUrl("")
    setSelectedImage(null)
    setUploadedImageUrl("")

    if (!userId) {
      return
    }

    let active = true
    realtimeDB.ref(userId).get()
      .then((snapshot) => {
        if (!active) {
          return
        }

        if (snapshot.exists()) {
          const userData = snapshot.val()
          setFirstName(userData.firstName || userData.firstname || "")
          setLastName(userData.lastName || userData.lastname || "")
          setEmail(userData.email || currentUser.email || "")
          setProfileImage(userData.profileImage || userData.profile_image || userData.profile_image_uri || "")
        }
        setProfileLoaded(true)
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
    let imageUploadFailed = false

    try {
      let savedProfileImage = profileImage
      if (selectedImage) {
        savedProfileImage = uploadedImageUrl
        if (!savedProfileImage) {
          const imageRef = storage.ref().child(`profile-images/${userId}/${Date.now()}-${selectedImage.name}`)
          try {
            const upload = await imageRef.put(selectedImage, {contentType: selectedImage.type})
            savedProfileImage = await upload.ref.getDownloadURL()
          } catch (uploadError) {
            imageUploadFailed = true
            throw uploadError
          }
          setUploadedImageUrl(savedProfileImage)
        }
      }

      const profileData = {
        firstName,
        lastName,
        firstname: firstName,
        lastname: lastName,
        email,
        profileImage: savedProfileImage,
        profile_image: savedProfileImage,
        profile_image_uri: savedProfileImage,
        temporary_user_id: userId,
        real_user_id: userId,
      }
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
      setError(imageUploadFailed
        ? "Could not upload your profile image. Your profile was not updated; please try again."
        : "Failed to update your profile. Some changes may already have been saved; please check before retrying.")
    } finally {
      setLoading(false)
    }
  }

  const handleImageChange = (event) => {
    const image = event.target.files?.[0]
    if (!image) {
      return
    }

    setUploadedImageUrl("")
    if (!SUPPORTED_PROFILE_IMAGE_TYPES.includes(image.type)) {
      setSelectedImage(null)
      setPreviewUrl("")
      setError("Choose a supported image: JPEG, PNG, WebP, or GIF.")
      event.target.value = ""
      return
    }
    if (image.size > MAX_PROFILE_IMAGE_SIZE) {
      setSelectedImage(null)
      setPreviewUrl("")
      setError("Choose an image that is 5 MB or smaller.")
      event.target.value = ""
      return
    }

    setError("")
    setSelectedImage(image)
    setPreviewUrl(URL.createObjectURL(image))
    event.target.value = ""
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
              <div className="profile-image-picker">
                <label htmlFor="profile-image">Profile image</label>
                <input
                  id="profile-image"
                  name="profile_image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  aria-describedby="profile-image-help"
                  onChange={handleImageChange}
                />
                <small id="profile-image-help">Choose a JPEG, PNG, WebP, or GIF image up to 5 MB.</small>
                {(previewUrl || profileImage) && (
                  <img
                    className="profile-image-preview"
                    src={previewUrl || profileImage}
                    alt="Profile image preview"
                  />
                )}
              </div>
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
              <Button disabled={loading || !profileLoaded} className="w-100" type="submit" color="blue">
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