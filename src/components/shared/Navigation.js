import React, {useState} from "react"
import {useNavigate} from "react-router-dom"
import {Bell, LogOut, Menu, Settings, X} from "lucide-react"
import ShowNotificationsInMainPage from "../notifications/ShowNotificationsInMainPage"
import "../../styles/navigation.css"
import {useAuth} from "../../contexts/AuthContext"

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
      <h1 className="notebook-nav__brand">Notebook</h1>
      <div className="notebook-nav__controls">
        <button
          type="button"
          className="notebook-nav__toggle"
          aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <X aria-hidden="true" focusable="false" /> : <Menu aria-hidden="true" focusable="false" />}
          <span className="notebook-nav__tooltip" aria-hidden="true">
            {isOpen ? "Close menu" : "Open menu"}
          </span>
        </button>
        <nav
          id="primary-navigation"
          className="notebook-nav__menu"
          aria-label="Primary navigation"
          hidden={!isOpen}
        >
          {/* Gallery navigation is temporarily hidden. */}
          {/*
          <button
            type="button"
            className="notebook-nav__item"
            aria-label="Images"
            onClick={() => navigateFromMenu("/images")}
          >
            <Images aria-hidden="true" focusable="false" />
            <span className="notebook-nav__tooltip" aria-hidden="true">Images</span>
          </button>
          */}
          <button
            type="button"
            className="notebook-nav__item"
            aria-label="Settings"
            onClick={() => navigateFromMenu("/update-profile")}
          >
            <Settings aria-hidden="true" focusable="false" />
            <span className="notebook-nav__tooltip" aria-hidden="true">Settings</span>
          </button>
          <button
            type="button"
            className="notebook-nav__item"
            aria-label="Notifications"
            aria-expanded={isNotificationsOpen}
            aria-controls="notification-panel"
            onClick={() => setIsNotificationsOpen((open) => !open)}
          >
            <Bell aria-hidden="true" focusable="false" />
            <span className="notebook-nav__tooltip" aria-hidden="true">Notifications</span>
          </button>
          <button type="button" className="notebook-nav__item" aria-label="Log out" onClick={handleLogout}>
            <LogOut aria-hidden="true" focusable="false" />
            <span className="notebook-nav__tooltip" aria-hidden="true">Log out</span>
          </button>
          {isNotificationsOpen && (
            <div id="notification-panel" className="notebook-nav__notifications">
              <ShowNotificationsInMainPage is_the_notification_section_visible />
            </div>
          )}
        </nav>
      </div>
      {error && <p className="notebook-nav__error" role="alert">{error}</p>}
    </header>
  )
}

export default Navigation