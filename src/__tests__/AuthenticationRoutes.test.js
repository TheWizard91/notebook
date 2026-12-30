import React from "react"
import {cleanup, fireEvent, render, screen, waitFor} from "@testing-library/react"
import DesktopVersion from "../components/DesktopVersion"
import MobileVersion from "../components/MobileVersion"

jest.mock("../contexts/AuthContext", () => {
  const React = require("react")
  const AuthContext = React.createContext(null)

  return {
    AuthProvider: ({children}) => {
      const [currentUser, setCurrentUser] = React.useState(global.__mockCurrentUser || null)
      const login = async () => {
        const user = {uid: "signed-in-user", email: "user@example.com"}
        setCurrentUser(user)
        return {user}
      }

      return React.createElement(
        AuthContext.Provider,
        {value: {currentUser, login}},
        children
      )
    },
    useAuth: () => React.useContext(AuthContext),
  }
})

jest.mock("../components/MainPage", () => {
  const React = require("react")
  return () => React.createElement("div", {"data-testid": "main-page"}, "Main page")
})

jest.mock("../components/profile/Dashboard", () => {
  const React = require("react")
  return () => React.createElement("div", {"data-testid": "dashboard"}, "Dashboard")
})

jest.mock("../components/profile/UpdateProfile", () => {
  const React = require("react")
  return () => React.createElement("div", {"data-testid": "update-profile"}, "Update profile")
})

jest.mock("../components/auth/SignUp", () => () => null)
jest.mock("../components/auth/ForgotPassword", () => () => null)
jest.mock("../components/notifications/NotificationsPage", () => () => null)
jest.mock("../components/images/Images", () => () => null)
jest.mock("../components/images/ImageUploader", () => () => null)
jest.mock("../components/notes/Note", () => () => null)
jest.mock("../components/New", () => () => null)
jest.mock("../components/shared/StartAppNav", () => () => null)
jest.mock("../components/auth/RegisterForm", () => () => null)

const layouts = [
  ["desktop", DesktopVersion],
  ["mobile", MobileVersion],
]

function navigateTo(path) {
  window.history.pushState({}, "", `${process.env.PUBLIC_URL || ""}${path}`)
}

describe.each(layouts)("%s authentication routes", (layoutName, Layout) => {
  beforeEach(() => {
    window.__mockCurrentUser = null
  })

  afterEach(() => {
    cleanup()
  })

  test.each(["/", "/mainpage", "/dashboard", "/update-profile"])(
    "redirects signed-out visitors from %s to the login form",
    (path) => {
      navigateTo(path)

      render(<Layout />)

      expect(screen.getByRole("heading", {name: "Log In"})).toBeTruthy()
    }
  )

  it("renders the main page for an authenticated visitor", () => {
    window.__mockCurrentUser = {uid: "signed-in-user"}
    navigateTo("/mainpage")

    render(<Layout />)

    expect(screen.getByTestId("main-page")).toBeTruthy()
  })

  it("logs in from the login form and navigates to the main page", async () => {
    navigateTo("/login")

    render(<Layout />)

    fireEvent.change(screen.getByPlaceholderText("Enter Email..."), {
      target: {value: "user@example.com"},
    })
    fireEvent.change(screen.getByPlaceholderText("Ennter Password..."), {
      target: {value: "password"},
    })
    fireEvent.click(screen.getByRole("button", {name: "Login"}))

    await waitFor(() => expect(screen.getByTestId("main-page")).toBeTruthy())
  })
})