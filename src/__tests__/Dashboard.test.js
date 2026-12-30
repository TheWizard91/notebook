import React from "react"
import {render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter} from "react-router-dom"
import Dashboard from "../components/profile/Dashboard"
import {useAuth} from "../contexts/AuthContext"
import realtimeDB from "../firebase/realtimeDatabase"

jest.mock("../contexts/AuthContext", () => ({useAuth: jest.fn()}))
jest.mock("../components/profile/UpdateProfile", () => () => null)
jest.mock("../firebase/realtimeDatabase", () => ({
  __esModule: true,
  default: {ref: jest.fn()},
}))

describe("Dashboard", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("does not read the database or crash when there is no user", () => {
    useAuth.mockReturnValue({currentUser: null})

    expect(() => render(<MemoryRouter><Dashboard /></MemoryRouter>)).not.toThrow()
    expect(realtimeDB.ref).not.toHaveBeenCalled()
  })

  it("loads profile data for the signed-in user", async () => {
    useAuth.mockReturnValue({currentUser: {uid: "user-1"}})
    let readCount = 0
    realtimeDB.ref.mockReturnValue({
      get: () => Promise.resolve({
        exists: () => readCount++ === 0,
        val: () => ({firstName: "Ada", lastName: "Lovelace", email: "ada@example.com"}),
      }),
    })

    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    expect(realtimeDB.ref).toHaveBeenCalledWith("user-1")
    await waitFor(() => expect(screen.getByText("Ada")).toBeTruthy())
    expect(screen.getByText("Lovelace")).toBeTruthy()
    expect(screen.getByText("ada@example.com")).toBeTruthy()
  })

  it("displays the saved profile image", async () => {
    useAuth.mockReturnValue({currentUser: {uid: "user-1"}})
    realtimeDB.ref.mockReturnValue({
      get: () => Promise.resolve({
        exists: () => true,
        val: () => ({firstName: "Ada", profileImage: "https://storage.example/profile.png"}),
      }),
    })

    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    const image = await screen.findByRole("img", {name: "Ada's profile image"})
    expect(image.getAttribute("src")).toBe("https://storage.example/profile.png")
  })

  it("shows a placeholder when no profile image is saved", async () => {
    useAuth.mockReturnValue({currentUser: {uid: "user-1"}})
    realtimeDB.ref.mockReturnValue({
      get: () => Promise.resolve({
        exists: () => true,
        val: () => ({firstName: "Ada"}),
      }),
    })

    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    expect((await screen.findByRole("img", {name: "Profile image placeholder"})).textContent).toBe("A")
  })

  it("never displays a password found in legacy profile data", async () => {
    useAuth.mockReturnValue({currentUser: {uid: "user-1"}})
    realtimeDB.ref.mockReturnValue({
      get: () => Promise.resolve({
        exists: () => true,
        val: () => ({firstName: "Ada", password: "legacy-secret"}),
      }),
    })

    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    await waitFor(() => expect(screen.getByText("Ada")).toBeTruthy())
    expect(screen.queryByText("legacy-secret")).toBeNull()
    expect(screen.queryByText(/password/i)).toBeNull()
  })

  it("loads a new profile when the authenticated user changes", async () => {
    useAuth.mockReturnValue({currentUser: {uid: "user-1"}})
    const readCounts = {}
    realtimeDB.ref.mockImplementation((uid) => ({
      get: () => Promise.resolve({
        exists: () => {
          readCounts[uid] = (readCounts[uid] || 0) + 1
          return readCounts[uid] === 1
        },
        val: () => ({firstName: uid === "user-1" ? "Ada" : "Grace"}),
      }),
    }))

    const view = render(<MemoryRouter><Dashboard /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText("Ada")).toBeTruthy())

    useAuth.mockReturnValue({currentUser: {uid: "user-2"}})
    view.rerender(<MemoryRouter><Dashboard /></MemoryRouter>)

    await waitFor(() => expect(screen.getByText("Grace")).toBeTruthy())
    expect(realtimeDB.ref).toHaveBeenNthCalledWith(1, "user-1")
    expect(realtimeDB.ref).toHaveBeenNthCalledWith(2, "user-2")
  })
})