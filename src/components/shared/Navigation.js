import React, {useEffect, useState} from "react"
import {useNavigate} from "react-router-dom"
import {Bell, LogOut, Menu, Settings, X} from "lucide-react"
import realtimeDB from "../../firebase/realtimeDatabase"
import "../../styles/navigation.css"
import {useAuth} from "../../contexts/AuthContext"

function Navigation() {
  const [isOpen, setIsOpen] = useState(false)
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const [error, setError] = useState("")
  const {currentUser, logout} = useAuth()
  const navigate = useNavigate()
  const menuToggleLabel = isOpen ? "Close navigation menu" : "Open navigation menu"
  const accessibleMenuToggleLabel = !isOpen && unreadNotificationCount
    ? `${menuToggleLabel}, ${unreadNotificationCount} unread notification${unreadNotificationCount === 1 ? "" : "s"}`
    : menuToggleLabel

  useEffect(() => {
    if (!currentUser?.uid) {
      setUnreadNotificationCount(0)
      return undefined
    }

    let isActive = true
    const profileRef = realtimeDB.ref(currentUser.uid)
    const handleProfileValue = (snapshot) => {
      if (!isActive) {
        return
      }
      const profile = snapshot.val()
      setUnreadNotificationCount(profile?.message && profile.messageRead !== true ? 1 : 0)
    }
    const handleProfileError = () => {
      if (isActive) {
        setUnreadNotificationCount(0)
      }
    }

    profileRef.on("value", handleProfileValue, handleProfileError)
    return () => {
      isActive = false
      profileRef.off("value", handleProfileValue)
    }
  }, [currentUser?.uid])

  const navigateFromMenu = (path) => {
    setIsOpen(false)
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
          aria-label={accessibleMenuToggleLabel}
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <X aria-hidden="true" focusable="false" /> : <Menu aria-hidden="true" focusable="false" />}
          {!isOpen && unreadNotificationCount > 0 && (
            <span className="notebook-nav__badge" aria-hidden="true">
              {unreadNotificationCount}
            </span>
          )}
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
            aria-label={unreadNotificationCount
              ? `Notifications, ${unreadNotificationCount} unread`
              : "Notifications"}
            onClick={() => navigateFromMenu("/notifications-page")}
          >
            <Bell aria-hidden="true" focusable="false" />
            {unreadNotificationCount > 0 && (
              <span className="notebook-nav__badge" aria-hidden="true">
                {unreadNotificationCount}
              </span>
            )}
            <span className="notebook-nav__tooltip" aria-hidden="true">Notifications</span>
          </button>
          <button type="button" className="notebook-nav__item" aria-label="Log out" onClick={handleLogout}>
            <LogOut aria-hidden="true" focusable="false" />
            <span className="notebook-nav__tooltip" aria-hidden="true">Log out</span>
          </button>
        </nav>
      </div>
      {error && <p className="notebook-nav__error" role="alert">{error}</p>}
    </header>
  )
}

export default Navigation