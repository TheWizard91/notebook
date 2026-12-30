import React, {useState} from "react"
import {useNavigate} from "react-router-dom"
import {Icon} from "semantic-ui-react"
import ShowNotificationsInMainPage from "./ShowNotificationsInMainPage"
import "../styles/navigation.css"
import {useAuth} from "../contexts/AuthContext"

function Navigation() {
  const [isOpen, setIsOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [error, setError] = useState("")
  const {logout} = useAuth()
  const navigate = useNavigate()

  const navigateFromMenu = (path) => {
    setIsOpen(false)
    setIsNotificationsOpen(false)
    navigate(path)
  }

  const handleLogout = async () => {
    setError("")
    try {
      await logout()
      navigateFromMenu("/login")
    } catch {
      setError("Failed to log out. Please try again.")
    }
  }

  return (
    <header id="my_navigation_bar" className="notebook-nav">
      <div className="notebook-nav__brand" aria-label="Notebook">
        <Icon name="book" aria-hidden="true" />
        <span>Notebook</span>
      </div>
      <button
        type="button"
        className="notebook-nav__toggle"
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={isOpen}
        aria-controls="primary-navigation"
        onClick={() => setIsOpen((open) => !open)}
      >
        <Icon name={isOpen ? "close" : "bars"} aria-hidden="true" />
      </button>
      <nav
        id="primary-navigation"
        className="notebook-nav__menu"
        aria-label="Primary navigation"
        hidden={!isOpen}
      >
        <button type="button" className="notebook-nav__item" onClick={() => navigateFromMenu("/images")}>
          <Icon name="images" aria-hidden="true" />
          <span>Images</span>
        </button>
        <button type="button" className="notebook-nav__item" onClick={() => navigateFromMenu("/update-profile")}>
          <Icon name="settings" aria-hidden="true" />
          <span>Settings</span>
        </button>
        <button
          type="button"
          className="notebook-nav__item"
          aria-expanded={isNotificationsOpen}
          aria-controls="notification-panel"
          onClick={() => setIsNotificationsOpen((open) => !open)}
        >
          <Icon name="bell" aria-hidden="true" />
          <span>Notifications</span>
        </button>
        <button type="button" className="notebook-nav__item" onClick={handleLogout}>
          <Icon name="sign out" aria-hidden="true" />
          <span>Log out</span>
        </button>
        {isNotificationsOpen && (
          <div id="notification-panel" className="notebook-nav__notifications">
            <ShowNotificationsInMainPage is_the_notification_section_visible />
          </div>
        )}
      </nav>
      {error && <p className="notebook-nav__error" role="alert">{error}</p>}
    </header>
  )
}

export default Navigation