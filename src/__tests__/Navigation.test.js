import React from "react"
import {fireEvent, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter, useLocation} from "react-router-dom"
import Navigation from "../components/shared/Navigation"
import {useAuth} from "../contexts/AuthContext"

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

  it("shows a text-only Notebook heading and named icon actions", () => {
    const {container} = renderNavigation()

    expect(screen.getByRole("heading", {name: "Notebook", level: 1})).toBeTruthy()
    expect(container.querySelector(".notebook-nav__brand .book.icon")).toBeNull()
    expect(container.querySelector(".notebook-nav__toggle svg.lucide-menu[aria-hidden='true']")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", {name: "Open navigation menu"}))
    expect(screen.getByRole("button", {name: "Images"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Settings"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Notifications"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Log out"})).toBeTruthy()
    expect(screen.getByText("Images", {selector: ".notebook-nav__tooltip"})).toBeTruthy()
    expect(container.querySelector(".notebook-nav__toggle svg.lucide-x[aria-hidden='true']")).toBeTruthy()
    expect(container.querySelector(".notebook-nav__item svg.lucide-images[aria-hidden='true']")).toBeTruthy()

    const controls = container.querySelector(".notebook-nav__controls")
    expect(controls.contains(screen.getByRole("button", {name: "Close navigation menu"}))).toBe(true)
    expect(controls.contains(screen.getByRole("button", {name: "Images"}))).toBe(true)

    fireEvent.click(screen.getByRole("button", {name: "Close navigation menu"}))
    expect(screen.getByRole("button", {name: "Open navigation menu"}).getAttribute("aria-expanded")).toBe("false")
    expect(screen.queryByRole("button", {name: "Images"})).toBeNull()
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