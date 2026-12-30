import React, {useState,useEffect} from 'react'
import {useAuth} from "../../contexts/AuthContext"
import {useNavigate} from "react-router-dom"
import {Card,Image,Button,Grid} from "semantic-ui-react"
import realtimeDB from '../../firebase/realtimeDatabase';

function Dashboard() {

  const [firstname,setFirstname] = useState()
  const [lastname,setLastname] = useState()
  const [profileImage,setProfileImage] = useState()
  const [profileImageUnavailable, setProfileImageUnavailable] = useState(false)
  const [email,setEmail] = useState()
  const {currentUser} = useAuth()
  const currentUserUID = currentUser?.uid
  const navigate = useNavigate()

  useEffect(() => {
    setFirstname(undefined)
    setLastname(undefined)
    setProfileImage(undefined)
    setEmail(undefined)

    if (!currentUserUID) {
      return
    }

    let active = true
    realtimeDB.ref(currentUserUID)
    .get()
    .then((snapshot) => {
      if (!active) {
        return
      }
      if(snapshot.exists()) {
        const userData = snapshot.val()
        const firstname = userData.firstName || userData.firstname
        const lastname = userData.lastName || userData.lastname
        const profileImage = userData.profileImage || userData.profile_image || userData.profile_image_uri
        const email = userData.email
        setFirstname(firstname)
        setLastname(lastname)
        setProfileImage(profileImage)
        setProfileImageUnavailable(false)
        setEmail(email)
      } else {
        console.log("No data available")
      }
    }).catch((error) => {
      if (active) {
        console.error(error)
      }
    })

    return () => {
      active = false
    }
  }, [currentUserUID])

  function handleEditProfile() {
    navigate("/update-profile")
  }

  if (!currentUserUID) {
    return null
  }

  return (
    <main id="dashboard" className="dashboard-page">
        <Card color="blue" className="dashboard-card" style={{width:"min(100%, 28rem)"}}>
          {profileImage && !profileImageUnavailable ? (
            <Image
              className="dashboard-profile-image"
              size="big"
              src={profileImage}
              alt={`${firstname || "User"}'s profile image`}
              onError={() => setProfileImageUnavailable(true)}
            />
          ) : (
            <div className="dashboard-profile-image-placeholder" role="img" aria-label="Profile image placeholder">
              {(firstname || email || "U").charAt(0).toUpperCase()}
            </div>
          )}
          <Card.Content>
            <Grid.Column>
              <Grid.Row style = {{display:"block"}}><strong>Firstname: </strong> {firstname}</Grid.Row>
              <Grid.Row style = {{display:"block"}}><strong>Lastname: </strong> {lastname}</Grid.Row>
              <Grid.Row style = {{display:"block"}}><strong>Email: </strong> {email}</Grid.Row>
            </Grid.Column>
          </Card.Content>
          <Card.Content extra>
            <Button 
              variant = "link" 
              className = "ui blue button"
              onClick = {handleEditProfile}
              data-tooltip = "Update to database." 
              data-position = "top center"
              style = {{width:"fitContent"}}
              color = "blue"
              >
                Update Profile
              </Button>
          </Card.Content>
        </Card>
    </main>
  )
}

export default Dashboard