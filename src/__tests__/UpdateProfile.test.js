import React from "react"
import {fireEvent, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter} from "react-router-dom"
import UpdateProfile from "../components/profile/UpdateProfile"
import {useAuth} from "../contexts/AuthContext"
import db from "../firebase/firestore"
import realtimeDB from "../firebase/realtimeDatabase"

jest.mock("../contexts/AuthContext", () => ({useAuth: jest.fn()}))
jest.mock("../firebase/firestore", () => ({
  __esModule: true,
  default: {collection: jest.fn()},
}))
jest.mock("../firebase/realtimeDatabase", () => ({
  __esModule: true,
  default: {ref: jest.fn()},
}))

const profileSet = jest.fn()
const firestoreDoc = jest.fn(() => ({set: profileSet}))
const realtimeUpdate = jest.fn()
const updateEmail = jest.fn()
const updatePassword = jest.fn()

describe("UpdateProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    db.collection.mockReturnValue({doc: firestoreDoc})
    firestoreDoc.mockReturnValue({set: profileSet})
    profileSet.mockResolvedValue(undefined)
    realtimeDB.ref.mockReturnValue({
      get: () => Promise.resolve({
        exists: () => true,
        val: () => ({
          firstName: "Ada",
          lastName: "Lovelace",
          email: "ada@example.com",
          password: "legacy-secret",
        }),
      }),
      update: realtimeUpdate,
    })
    realtimeUpdate.mockResolvedValue(undefined)
    updateEmail.mockResolvedValue(undefined)
    updatePassword.mockResolvedValue(undefined)
    useAuth.mockReturnValue({
      currentUser: {uid: "user-1", email: "ada@example.com"},
      updateEmail,
      updatePassword,
    })
  })

  it("loads profile details without displaying or persisting a stored password", async () => {
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)

    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))
    expect(screen.getByLabelText("Lastname").value).toBe("Lovelace")
    expect(screen.getByLabelText("Email").value).toBe("ada@example.com")
    expect(screen.getByLabelText("New password").value).toBe("")
    expect(screen.queryByDisplayValue("legacy-secret")).toBeNull()

    fireEvent.change(screen.getByLabelText("Firstname"), {target: {value: "Augusta"}})
    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    await waitFor(() => expect(profileSet).toHaveBeenCalled())
    expect(db.collection).toHaveBeenCalledWith("users")
    expect(firestoreDoc).toHaveBeenCalledWith("user-1")
    expect(profileSet).toHaveBeenCalled()
    expect(profileSet.mock.calls[0][0]).toMatchObject({firstName: "Augusta", lastName: "Lovelace"})
    expect(profileSet.mock.calls[0][0]).not.toHaveProperty("password")
    expect(realtimeUpdate.mock.calls[0][0]).not.toHaveProperty("password")
    expect(updatePassword).not.toHaveBeenCalled()
  })

  it("rejects mismatched new passwords without writing profile changes", async () => {
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))

    fireEvent.change(screen.getByLabelText("New password"), {target: {value: "first-password"}})
    fireEvent.change(screen.getByLabelText("Confirm new password"), {target: {value: "different-password"}})
    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    expect(screen.getByRole("alert").textContent).toMatch(/passwords do not match/i)
    expect(profileSet).not.toHaveBeenCalled()
    expect(realtimeUpdate).not.toHaveBeenCalled()
  })
})