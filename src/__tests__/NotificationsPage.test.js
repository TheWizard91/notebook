import React from "react"
import {act, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter} from "react-router-dom"
import NotificationsPage from "../components/notifications/NotificationsPage"
import {useAuth} from "../contexts/AuthContext"
import realtimeDB, {SERVER_TIMESTAMP} from "../firebase/realtimeDatabase"

jest.mock("../contexts/AuthContext", () => ({useAuth: jest.fn()}))
jest.mock("../firebase/realtimeDatabase", () => ({
  __esModule: true,
  SERVER_TIMESTAMP: {".sv": "timestamp"},
  default: {ref: jest.fn()},
}))

const ONE_DAY = 24 * 60 * 60 * 1000
let profileListener
let profileRef
let currentProfile
const transaction = jest.fn()

function snapshotFor(profile) {
  return {val: () => profile}
}

function emitProfile(profile) {
  currentProfile = profile
  act(() => profileListener(snapshotFor(profile)))
}

function renderNotificationsPage() {
  return render(<MemoryRouter><NotificationsPage /></MemoryRouter>)
}

describe("NotificationsPage", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    profileListener = null
    currentProfile = null
    profileRef = {
      on: jest.fn((event, listener) => {
        profileListener = listener
      }),
      off: jest.fn(),
      transaction,
    }
    transaction.mockImplementation((updateProfile) => {
      const updatedProfile = updateProfile(currentProfile)
      if (updatedProfile === undefined) {
        return Promise.resolve({committed: false, snapshot: snapshotFor(currentProfile)})
      }

      currentProfile = updatedProfile
      if (currentProfile.messageViewedAt === SERVER_TIMESTAMP) {
        currentProfile = {...currentProfile, messageViewedAt: Date.now()}
      }
      if (profileListener) {
        act(() => profileListener(snapshotFor(currentProfile)))
      }
      return Promise.resolve({committed: true, snapshot: snapshotFor(currentProfile)})
    })
    realtimeDB.ref.mockReturnValue(profileRef)
    useAuth.mockReturnValue({currentUser: {uid: "user-1"}})
  })

  afterEach(() => {
    jest.clearAllTimers()
    jest.useRealTimers()
  })

  it("shows the welcome notification, records its first view, and exposes an arrow-only return control", async () => {
    const {unmount} = renderNotificationsPage()

    expect(realtimeDB.ref).toHaveBeenCalledWith("user-1")
    expect(profileRef.on).toHaveBeenCalledWith("value", expect.any(Function), expect.any(Function))
    emitProfile({
      message: "Marco welcome to Notebook!",
      time: "Thu, Dec 31, 2026",
      messageRead: false,
    })

    expect(await screen.findByText("Marco welcome to Notebook!")).toBeTruthy()
    expect(screen.getByText("Thu, Dec 31, 2026")).toBeTruthy()
    expect(screen.getByRole("heading", {name: "Notifications", level: 1})).toBeTruthy()
    const notificationCard = screen.getByRole("article", {name: "Welcome notification"})
    expect(notificationCard.querySelector("svg")).toBeNull()
    expect(screen.getByRole("heading", {name: "Welcome", level: 2})).toBeTruthy()
    const backLink = screen.getByRole("link", {name: "Back to Notebook"})
    expect(backLink.getAttribute("href")).toBe("/mainpage")
    expect(backLink.className).toContain("notifications-page__back-link")
    expect(backLink.querySelector("svg")).toBeTruthy()
    expect(backLink.querySelector(".notifications-page__back-label").textContent).toBe("Back to Notebook")
    await waitFor(() => expect(transaction).toHaveBeenCalledTimes(1))
    expect(currentProfile.messageRead).toBe(true)
    expect(Number.isFinite(currentProfile.messageViewedAt)).toBe(true)

    unmount()
    expect(profileRef.off).toHaveBeenCalledWith("value", profileListener)
  })

  it("shows an empty state and does not create a read marker without a message", async () => {
    renderNotificationsPage()
    emitProfile({firstName: "Marco"})

    expect(await screen.findByText("No notifications yet.")).toBeTruthy()
    expect(transaction).not.toHaveBeenCalled()
  })

  it("keeps the card readable when the notification has no date", async () => {
    renderNotificationsPage()
    emitProfile({message: "Welcome!", messageRead: true})

    expect(await screen.findByText("Welcome!")).toBeTruthy()
    expect(screen.getByText("Date unavailable")).toBeTruthy()
    expect(Number.isFinite(currentProfile.messageViewedAt)).toBe(true)
  })

  it("reports when Firebase cannot save the read marker", async () => {
    transaction.mockRejectedValueOnce(new Error("permission denied"))
    renderNotificationsPage()
    emitProfile({message: "Welcome to Notebook!", messageRead: false})

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(screen.getByText("Welcome to Notebook!")).toBeTruthy()
  })

  it("removes a viewed welcome message after 24 hours and preserves other profile fields", async () => {
    renderNotificationsPage()
    emitProfile({
      firstName: "Marco",
      message: "Welcome!",
      messageRead: true,
      messageViewedAt: Date.now() - ONE_DAY,
      time: "Thu, Dec 31, 2026",
    })

    expect(await screen.findByText("No notifications yet.")).toBeTruthy()
    expect(currentProfile).toEqual({firstName: "Marco", time: "Thu, Dec 31, 2026"})
  })

  it("removes the message when its 24-hour timer expires while the page is open", async () => {
    jest.useFakeTimers()
    renderNotificationsPage()
    const viewedAt = Date.now()
    emitProfile({message: "Welcome!", messageRead: true, messageViewedAt: viewedAt})

    expect(await screen.findByText("Welcome!")).toBeTruthy()
    expect(transaction).not.toHaveBeenCalled()
    act(() => jest.advanceTimersByTime(ONE_DAY))

    expect(await screen.findByText("No notifications yet.")).toBeTruthy()
    expect(currentProfile).toEqual({})
  })

  it("does not remove a replacement message using an expired message's timer", async () => {
    let updateExpiredProfile
    transaction.mockImplementationOnce((updateProfile) => {
      updateExpiredProfile = updateProfile
      return Promise.resolve({committed: false, snapshot: snapshotFor(currentProfile)})
    })
    renderNotificationsPage()
    emitProfile({message: "Old welcome", messageRead: true, messageViewedAt: Date.now() - ONE_DAY})

    await waitFor(() => expect(updateExpiredProfile).toBeDefined())
    currentProfile = {message: "A newer notification", messageRead: false}
    expect(updateExpiredProfile(currentProfile)).toBeUndefined()
    expect(currentProfile.message).toBe("A newer notification")
  })

  it("keeps an expired notification visible and reports a cleanup failure", async () => {
    transaction.mockRejectedValueOnce(new Error("permission denied"))
    renderNotificationsPage()
    emitProfile({message: "Welcome!", messageRead: true, messageViewedAt: Date.now() - ONE_DAY})

    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(screen.getByText("Welcome!")).toBeTruthy()
    expect(currentProfile.message).toBe("Welcome!")
  })
})