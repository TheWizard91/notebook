import React from "react"
import {fireEvent, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter} from "react-router-dom"
import SignUp from "../components/auth/SignUp"
import {useAuth} from "../contexts/AuthContext"
import db from "../firebase/firestore"
import realtimeDB from "../firebase/realtimeDatabase"

jest.mock("../contexts/AuthContext", () => ({useAuth: jest.fn()}))
jest.mock("../components/auth/LogIn", () => () => null)
jest.mock("../components/auth/RegisterForm", () => () => null)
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
const realtimeSet = jest.fn()
const signup = jest.fn()
const logout = jest.fn()

function renderSignUp() {
  return render(<MemoryRouter><SignUp /></MemoryRouter>)
}

function fillForm() {
  fireEvent.change(screen.getByPlaceholderText("Enter Firstname..."), {
    target: {value: "Ada"},
  })
  fireEvent.change(screen.getByPlaceholderText("Enter Lastname..."), {
    target: {value: "Lovelace"},
  })
  fireEvent.change(screen.getByPlaceholderText("Enter Email..."), {
    target: {value: "ada@example.com"},
  })
  fireEvent.change(screen.getByPlaceholderText("Enter Password..."), {
    target: {value: "long-password"},
  })
  fireEvent.change(screen.getByPlaceholderText("Confirm Password..."), {
    target: {value: "long-password"},
  })
}

describe("SignUp", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    db.collection.mockReturnValue({doc: firestoreDoc})
    firestoreDoc.mockReturnValue({set: profileSet})
    realtimeDB.ref.mockReturnValue({set: realtimeSet})
    profileSet.mockResolvedValue(undefined)
    realtimeSet.mockResolvedValue(undefined)
    signup.mockResolvedValue({user: {uid: "auth-user-1"}})
    logout.mockResolvedValue(undefined)
    useAuth.mockReturnValue({signup, logout})
  })

  it("creates UID-keyed profile records only after auth and never persists a password", async () => {
    renderSignUp()
    fillForm()

    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    await waitFor(() => expect(profileSet).toHaveBeenCalled())
    expect(db.collection).toHaveBeenCalledWith("users")
    expect(firestoreDoc).toHaveBeenCalledWith("auth-user-1")
    expect(profileSet).toHaveBeenCalled()
    expect(signup).toHaveBeenCalledWith("ada@example.com", "long-password")
    expect(realtimeDB.ref).toHaveBeenCalledWith("auth-user-1")
    expect(profileSet.mock.invocationCallOrder[0]).toBeGreaterThan(signup.mock.invocationCallOrder[0])
    expect(profileSet.mock.calls[0][0]).not.toHaveProperty("password")
    expect(realtimeSet.mock.calls[0][0]).not.toHaveProperty("password")
    expect(profileSet.mock.calls[0][0]).toMatchObject({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
    })
  })

  it("does not create an account when password confirmation does not match", () => {
    renderSignUp()
    fillForm()
    fireEvent.change(screen.getByPlaceholderText("Confirm Password..."), {
      target: {value: "different-password"},
    })

    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    expect(screen.getByRole("alert").textContent).toMatch(/password.*match/i)
    expect(signup).not.toHaveBeenCalled()
    expect(profileSet).not.toHaveBeenCalled()
  })

  it("does not write profile data when Firebase Authentication rejects signup", async () => {
    signup.mockRejectedValue(new Error("auth failed"))
    renderSignUp()
    fillForm()

    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/failed to create/i))
    expect(profileSet).not.toHaveBeenCalled()
    expect(realtimeSet).not.toHaveBeenCalled()
  })

  it("prevents a duplicate signup retry if profile storage fails after auth succeeds", async () => {
    profileSet.mockRejectedValue(new Error("profile write failed"))
    renderSignUp()
    fillForm()

    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/account was created/i))
    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    expect(signup).toHaveBeenCalledTimes(1)
  })
})