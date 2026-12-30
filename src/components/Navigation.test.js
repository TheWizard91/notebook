import React from "react"
import {fireEvent, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter, useLocation} from "react-router-dom"
import Navigation from "./Navigation"
import {useAuth} from "../contexts/AuthContext"

jest.mock("../contexts/AuthContext", () => ({useAuth: jest.fn()}))
jest.mock("./LogIn", () => () => null)
jest.mock("./New", () => () => null)
jest.mock("./SignUp", () => () => null)
jest.mock("./UpdateProfile", () => () => null)
jest.mock("./NotificationsPage", () => () => null)
jest.mock("./Images", () => () => null)
jest.mock("./ShowNotificationsInMainPage", () => () => (
  <div data-testid="notifications-panel">Notifications</div>
))
jest.mock("../firebase/firebase", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/firestore", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/Storage", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/realtimeDatabase", () => ({__esModule: true, default: {}}))

const logout = jest.fn()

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
    logout.mockResolvedValue(undefined)
    useAuth.mockReturnValue({logout})
  })

  it("opens the accessible navigation and shows notifications on request", () => {
    renderNavigation()

    const menuButton = screen.getByRole("button", {name: "Open navigation menu"})
    expect(menuButton.getAttribute("aria-expanded")).toBe("false")
    fireEvent.click(menuButton)

    expect(screen.getByRole("button", {name: "Close navigation menu"}).getAttribute("aria-expanded")).toBe("true")
    fireEvent.click(screen.getByRole("button", {name: "Notifications"}))
    expect(screen.getByTestId("notifications-panel")).toBeTruthy()
  })

  it("navigates to images and profile settings from menu actions", () => {
    renderNavigation()
    fireEvent.click(screen.getByRole("button", {name: "Open navigation menu"}))

    fireEvent.click(screen.getByRole("button", {name: "Images"}))
    expect(screen.getByTestId("current-path").textContent).toBe("/images")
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