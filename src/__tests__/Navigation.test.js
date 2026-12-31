import React from "react"
import {act, fireEvent, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter, useLocation} from "react-router-dom"
import Navigation from "../components/shared/Navigation"
import {useAuth} from "../contexts/AuthContext"
import realtimeDB from "../firebase/realtimeDatabase"

jest.mock("../contexts/AuthContext", () => ({useAuth: jest.fn()}))
jest.mock("../components/auth/LogIn", () => () => null)
jest.mock("../components/New", () => () => null)
jest.mock("../components/auth/SignUp", () => () => null)
jest.mock("../components/profile/UpdateProfile", () => () => null)
jest.mock("../components/notifications/NotificationsPage", () => () => null)
jest.mock("../components/images/Images", () => () => null)
jest.mock("../components/notifications/ShowNotificationsInMainPage", () => () => (
  <div data-testid="notifications-panel">Notifications</div>
))
jest.mock("../firebase/firebase", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/firestore", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/Storage", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/realtimeDatabase", () => ({
  __esModule: true,
  default: {ref: jest.fn()},
}))

const logout = jest.fn()
let profileValueListener

function CurrentPath() {
  const {pathname} = useLocation()
  return <span data-testid="current-path">{pathname}</span>
}

function renderNavigation() {
  return render(
    <MemoryRouter initialEntries={["/mainpage"]}>
      <Navigation />
      <CurrentPath />
    </MemoryRouter>
  )
}

describe("Navigation", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    profileValueListener = null
    logout.mockResolvedValue(undefined)
    useAuth.mockReturnValue({logout})
  })

  it("shows a text-only Notebook heading and named actions without the gallery button", () => {
    const {container} = renderNavigation()

    expect(screen.getByRole("heading", {name: "Notebook", level: 1})).toBeTruthy()
    expect(container.querySelector(".notebook-nav__brand .book.icon")).toBeNull()
    expect(container.querySelector(".notebook-nav__toggle svg.lucide-menu[aria-hidden='true']")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", {name: "Open navigation menu"}))
    expect(screen.queryByRole("button", {name: "Images"})).toBeNull()
    expect(screen.getByRole("button", {name: "Settings"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Notifications"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Log out"})).toBeTruthy()
    expect(screen.queryByText("Images", {selector: ".notebook-nav__tooltip"})).toBeNull()
    expect(container.querySelector(".notebook-nav__toggle svg.lucide-x[aria-hidden='true']")).toBeTruthy()
    expect(container.querySelector(".notebook-nav__item svg.lucide-images[aria-hidden='true']")).toBeNull()

    const controls = container.querySelector(".notebook-nav__controls")
    expect(controls.contains(screen.getByRole("button", {name: "Close navigation menu"}))).toBe(true)
    expect(controls.contains(screen.getByRole("button", {name: "Settings"}))).toBe(true)

    fireEvent.click(screen.getByRole("button", {name: "Close navigation menu"}))
    expect(screen.getByRole("button", {name: "Open navigation menu"}).getAttribute("aria-expanded")).toBe("false")
    expect(screen.queryByRole("button", {name: "Images"})).toBeNull()
  })

  it("opens the accessible navigation and navigates to notifications", () => {
    renderNavigation()

    const menuButton = screen.getByRole("button", {name: "Open navigation menu"})
    expect(menuButton.getAttribute("aria-expanded")).toBe("false")
    fireEvent.click(menuButton)

    expect(screen.getByRole("button", {name: "Close navigation menu"}).getAttribute("aria-expanded")).toBe("true")
    fireEvent.click(screen.getByRole("button", {name: "Notifications"}))
    expect(screen.getByTestId("current-path").textContent).toBe("/notifications-page")
    expect(screen.queryByTestId("notifications-panel")).toBeNull()
  })

  it("shows one unread welcome notification and removes the badge when it is marked read", () => {
    useAuth.mockReturnValue({logout, currentUser: {uid: "user-1"}})
    realtimeDB.ref.mockReturnValue({
      on: jest.fn((event, listener) => {
        profileValueListener = listener
      }),
      off: jest.fn(),
    })
    const {unmount} = renderNavigation()

    expect(realtimeDB.ref).toHaveBeenCalledWith("user-1")
    act(() => profileValueListener({val: () => ({message: "Welcome to Notebook!", messageRead: false})}))
    const closedMenuButton = screen.getByRole("button", {name: "Open navigation menu, 1 unread notification"})
    expect(closedMenuButton.querySelector(".notebook-nav__badge").textContent).toBe("1")

    fireEvent.click(closedMenuButton)
    const notificationsButton = screen.getByRole("button", {name: "Notifications, 1 unread"})
    expect(notificationsButton.querySelector(".notebook-nav__badge").textContent).toBe("1")

    act(() => profileValueListener({val: () => ({message: "Welcome to Notebook!", messageRead: true})}))
    expect(screen.getByRole("button", {name: "Notifications"})).toBeTruthy()
    expect(screen.queryByText("1", {selector: ".notebook-nav__badge"})).toBeNull()

    unmount()
  })

  it("navigates to profile settings from menu actions", () => {
    renderNavigation()
    fireEvent.click(screen.getByRole("button", {name: "Open navigation menu"}))

    fireEvent.click(screen.getByRole("button", {name: "Settings"}))
    expect(screen.getByTestId("current-path").textContent).toBe("/update-profile")
  })

  it("logs out before navigating to login", async () => {
    renderNavigation()
    fireEvent.click(screen.getByRole("button", {name: "Open navigation menu"}))
    fireEvent.click(screen.getByRole("button", {name: "Log out"}))

    await waitFor(() => expect(screen.getByTestId("current-path").textContent).toBe("/login"))
    expect(logout).toHaveBeenCalledTimes(1)
  })
})