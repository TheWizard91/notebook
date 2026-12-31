import React, {useEffect, useRef, useState} from "react"
import {useAuth} from "../../contexts/AuthContext"
import realtimeDB from "../../firebase/realtimeDatabase"
import storage from "../../firebase/Storage"
import {Link, useNavigate} from "react-router-dom"
import {ArrowLeft, Camera, LockKeyhole, UserRound} from "lucide-react"
import {Button, Form} from "semantic-ui-react"
import db from "../../firebase/firestore"
import "../../styles/responsiveForms.css"
import "../../styles/profileSettings.css"

const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024
const SUPPORTED_PROFILE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]

function safeFirebaseCode(error, service) {
  if (typeof error?.code !== "string") {
    return ""
  }

  const code = error.code.toLowerCase().replace(/_/g, "-")
  if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(code)) {
    return ""
  }

  return code.includes("/") ? code : `${service}/${code}`
}

function errorWithCode(message, error, service) {
  const code = safeFirebaseCode(error, service)
  return code ? `${message} (${code})` : message
}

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
  const currentUserRef = useRef(currentUser)
  const successfulEmailUpdateRef = useRef("")
  const passwordUpdateCompletedRef = useRef(false)
  currentUserRef.current = currentUser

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
    setEmail(currentUserRef.current?.email || "")
    setNewPassword("")
    setConfirmNewPassword("")
    setProfileImage("")
    setPreviewUrl("")
    setSelectedImage(null)
    setUploadedImageUrl("")
    successfulEmailUpdateRef.current = ""
    passwordUpdateCompletedRef.current = false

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
          setEmail(currentUserRef.current?.email || userData.email || "")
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
  }, [userId])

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
    let failureStage = "email"

    try {
      if (email !== currentUser.email && successfulEmailUpdateRef.current !== email) {
        await updateEmail(email)
        successfulEmailUpdateRef.current = email
      }

      failureStage = "password"
      if (newPassword && !passwordUpdateCompletedRef.current) {
        await updatePassword(newPassword)
        passwordUpdateCompletedRef.current = true
      }

      let savedProfileImage = profileImage
      if (selectedImage) {
        savedProfileImage = uploadedImageUrl
        if (!savedProfileImage) {
          failureStage = "image"
          const imageRef = storage.ref().child(`profile-images/${userId}/${Date.now()}-${selectedImage.name}`)
          const upload = await imageRef.put(selectedImage, {contentType: selectedImage.type})
          savedProfileImage = await upload.ref.getDownloadURL()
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
      failureStage = "firestore"
      await db.collection("users").doc(userId).set(profileData, {merge: true})
      failureStage = "realtime-database"
      await realtimeDB.ref(userId).update(profileData)
      navigate("/mainpage")
    } catch (updateError) {
      const codeService = {
        email: "auth",
        password: "auth",
        image: "storage",
        firestore: "firestore",
        "realtime-database": "realtime-database",
      }[failureStage]
      const message = {
        email: "Could not update your sign-in email. Profile data was not saved.",
        password: "Could not update your password. Your sign-in email may already have changed; profile data was not saved.",
        image: "Could not upload your profile image. Your sign-in details may already have been updated; profile data was not saved.",
        firestore: "Could not save your profile to Firestore. Your sign-in details may already have been updated; please retry.",
        "realtime-database": "Your Firestore profile was saved, but Realtime Database could not be updated. Please retry.",
      }[failureStage]
      setError(errorWithCode(message, updateError, codeService))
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
    <main className="profile-settings-page">
      <div className="profile-settings">
        <header className="profile-settings__header">
          <Link className="profile-settings__back-link" to="/mainpage">
            <ArrowLeft aria-hidden="true" focusable="false" />
            Back to notebook
          </Link>
          <p className="profile-settings__eyebrow">Account</p>
          <h1 id="profile-settings-title">Profile settings</h1>
          <p className="profile-settings__intro">Manage your details, profile photo, and sign-in security.</p>
        </header>

        <section className="profile-settings__card" aria-labelledby="profile-settings-title">
          <Form className="profile-settings__form" onSubmit={handleSubmit}>
            {error && <div role="alert" className="profile-settings__error ui negative message">{error}</div>}
            {!profileLoaded && !error && (
              <p className="profile-settings__loading" role="status">Loading your profile…</p>
            )}

            <section className="profile-settings__section" aria-labelledby="profile-details-title">
              <div className="profile-settings__section-heading">
                <span className="profile-settings__section-icon">
                  <UserRound aria-hidden="true" focusable="false" />
                </span>
                <div>
                  <h2 id="profile-details-title">Profile details</h2>
                  <p>These details are shown on your account.</p>
                </div>
              </div>
              <div className="profile-settings__fields">
                <Form.Input
                  id="profile-firstname"
                  name="firstname"
                  label="Firstname"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
                <Form.Input
                  id="profile-lastname"
                  name="lastname"
                  label="Lastname"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
                <Form.Input
                  id="profile-email"
                  name="email"
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </section>

            <section className="profile-settings__section" aria-labelledby="profile-photo-title">
              <div className="profile-settings__section-heading">
                <span className="profile-settings__section-icon">
                  <Camera aria-hidden="true" focusable="false" />
                </span>
                <div>
                  <h2 id="profile-photo-title">Profile photo</h2>
                  <p>Choose an image that represents you.</p>
                </div>
              </div>
              <div className="profile-settings__photo-row">
                <div className="profile-settings__avatar">
                  {(previewUrl || profileImage) ? (
                    <img
                      className="profile-image-preview"
                      src={previewUrl || profileImage}
                      alt="Profile preview"
                    />
                  ) : (
                    <UserRound aria-hidden="true" focusable="false" />
                  )}
                </div>
                <div className="profile-settings__photo-controls">
                  <label className="profile-settings__file-label" htmlFor="profile-image">
                    <Camera aria-hidden="true" focusable="false" />
                    Choose image
                  </label>
                  <input
                    className="profile-settings__file-input"
                    id="profile-image"
                    name="profile_image"
                    type="file"
                    aria-label="Profile image"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    aria-describedby="profile-image-help"
                    onChange={handleImageChange}
                  />
                  <small id="profile-image-help">JPEG, PNG, WebP, or GIF. Maximum size: 5 MB.</small>
                  {selectedImage && <span className="profile-settings__file-name">Selected: {selectedImage.name}</span>}
                </div>
              </div>
            </section>

            <section className="profile-settings__section" aria-labelledby="profile-security-title">
              <div className="profile-settings__section-heading">
                <span className="profile-settings__section-icon">
                  <LockKeyhole aria-hidden="true" focusable="false" />
                </span>
                <div>
                  <h2 id="profile-security-title">Sign-in security</h2>
                  <p>Leave both password fields blank to keep your current password.</p>
                </div>
              </div>
              <div className="profile-settings__fields">
                <Form.Input
                  id="profile-new-password"
                  name="new_password"
                  label="New password"
                  placeholder="Enter a new password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    if (e.target.value !== newPassword) {
                      passwordUpdateCompletedRef.current = false
                    }
                    setNewPassword(e.target.value)
                  }}
                />
                <Form.Input
                  id="profile-confirm-password"
                  name="confirm_new_password"
                  label="Confirm new password"
                  placeholder="Enter the new password again"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                />
              </div>
            </section>

            <div className="profile-settings__actions">
              <Link className="profile-settings__cancel" to="/mainpage">Cancel</Link>
              <Button
                disabled={loading || !profileLoaded}
                className="profile-settings__submit"
                type="submit"
              >
                {loading ? "Saving…" : "Update"}
              </Button>
            </div>
          </Form>
        </section>
      </div>
    </main>
  )
}

export default UpdateProfile