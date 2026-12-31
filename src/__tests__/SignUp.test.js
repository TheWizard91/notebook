import React from "react"
import {fireEvent, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter} from "react-router-dom"
import SignUp from "../components/auth/SignUp"
import {useAuth} from "../contexts/AuthContext"
import db from "../firebase/firestore"
import realtimeDB from "../firebase/realtimeDatabase"
import storage from "../firebase/Storage"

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
jest.mock("../firebase/Storage", () => ({
  __esModule: true,
  default: {ref: jest.fn()},
}))

const profileSet = jest.fn()
const firestoreDoc = jest.fn(() => ({set: profileSet}))
const realtimeSet = jest.fn()
const storageChild = jest.fn()
const storageUpload = jest.fn()
const storageGetDownloadURL = jest.fn()
const signup = jest.fn()
const logout = jest.fn()
const originalFetch = global.fetch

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
    storage.ref.mockReturnValue({child: storageChild})
    storageChild.mockReturnValue({put: storageUpload, getDownloadURL: storageGetDownloadURL})
    profileSet.mockResolvedValue(undefined)
    realtimeSet.mockResolvedValue(undefined)
    storageUpload.mockResolvedValue(undefined)
    storageGetDownloadURL.mockResolvedValue("https://storage.example/profile-image")
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      blob: jest.fn().mockResolvedValue(new Blob(["default image"], {type: "image/png"})),
    })
    signup.mockResolvedValue({user: {uid: "auth-user-1"}})
    logout.mockResolvedValue(undefined)
    useAuth.mockReturnValue({signup, logout})
  })

  afterEach(() => {
    jest.restoreAllMocks()
    if (originalFetch === undefined) {
      delete global.fetch
    } else {
      global.fetch = originalFetch
    }
  })

  it("uses the matching auth-page styling and keeps the login link below the card", () => {
    const {container} = renderSignUp()
    const shell = container.querySelector(".signup-page-shell")
    const page = container.querySelector(".signup-page")
    const heading = screen.getByRole("heading", {name: "Sign Up"})
    const submitButton = screen.getByRole("button", {name: "Sign Up"})

    expect(shell).not.toBeNull()
    expect(page).not.toBeNull()
    expect(heading.textContent).toBe("Sign Up")
    expect(submitButton.classList.contains("signup-submit-button")).toBe(true)

    const card = container.querySelector(".responsive-form-card")
    const loginLink = screen.getByRole("link", {name: "Log In"})
    expect(card.compareDocumentPosition(loginLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it("renders decorative Lucide icons for every labeled signup field", () => {
    const {container} = renderSignUp()
    const icons = container.querySelectorAll(".signup-page .auth-input-icon")

    expect(icons).toHaveLength(5)
    expect(Array.from(icons).every((icon) => icon.getAttribute("aria-hidden") === "true")).toBe(true)
    expect(screen.getByLabelText("Firstname")).toBeTruthy()
    expect(screen.getByLabelText("Confirm Password")).toBeTruthy()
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
    expect(storageChild).toHaveBeenCalledWith(expect.stringMatching(/^auth-user-1\/profile_image\/.+$/))
    expect(storageUpload).toHaveBeenCalledWith(expect.any(Blob), {contentType: "image/png"})
    expect(storageGetDownloadURL).toHaveBeenCalledTimes(1)
    expect(profileSet.mock.invocationCallOrder[0]).toBeGreaterThan(signup.mock.invocationCallOrder[0])
    expect(profileSet.mock.calls[0][0]).not.toHaveProperty("password")
    expect(realtimeSet.mock.calls[0][0]).not.toHaveProperty("password")
    expect(profileSet.mock.calls[0][0]).toMatchObject({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
    })
    const firestoreProfile = profileSet.mock.calls[0][0]
    const realtimeProfile = realtimeSet.mock.calls[0][0]
    expect(firestoreProfile.profileImage).toBe("https://storage.example/profile-image")
    expect(firestoreProfile.profile_image).toBe(firestoreProfile.profileImage)
    expect(firestoreProfile.profile_image_uri).toBe(firestoreProfile.profileImage)
    expect(realtimeProfile.profileImage).toBe(firestoreProfile.profileImage)
    expect(realtimeProfile.profile_image).toBe(firestoreProfile.profileImage)
    expect(realtimeProfile.profile_image_uri).toBe(firestoreProfile.profileImage)
    expect(realtimeProfile.messageRead).toBe(false)
  })

  it.each([
    ["alexas_fotos-ai-generated-8961693_1920.png", 0.01],
    ["aristal-ai-generated-8529788_1920.jpg", 0.15],
    ["desiignhoud-ai-generated-8229330_1920.jpg", 0.3],
    ["mohamed_hassan-ai-generated-7913667_1920.jpg", 0.45],
    ["ray_shrewsberry-ai-generated-8760291_1920.jpg", 0.6],
    ["tommyvideo-ai-generated-7734382_1920.jpg", 0.75],
    ["tommyvideo-ai-generated-7747171_1920.jpg", 0.9],
  ])("randomly assigns %s to both profile records", async (imageName, randomValue) => {
    jest.spyOn(Math, "random").mockReturnValue(randomValue)
    renderSignUp()
    fillForm()

    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    await waitFor(() => expect(profileSet).toHaveBeenCalled())
    const firestoreProfile = profileSet.mock.calls[0][0]
    const realtimeProfile = realtimeSet.mock.calls[0][0]
    expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`/default-images/${imageName}$`)))
    expect(storageChild).toHaveBeenCalledWith(`auth-user-1/profile_image/${imageName}`)
    expect(firestoreProfile.profileImage).toBe("https://storage.example/profile-image")
    expect(realtimeProfile.profileImage).toBe(firestoreProfile.profileImage)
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

  it("does not save profile records when the default image cannot be loaded", async () => {
    global.fetch.mockResolvedValue({ok: false})
    renderSignUp()
    fillForm()

    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/account was created/i))
    expect(storageUpload).not.toHaveBeenCalled()
    expect(profileSet).not.toHaveBeenCalled()
    expect(realtimeSet).not.toHaveBeenCalled()
  })

  it("does not save profile records when the Storage upload fails", async () => {
    storageUpload.mockRejectedValue(new Error("storage upload failed"))
    renderSignUp()
    fillForm()

    fireEvent.click(screen.getByRole("button", {name: "Sign Up"}))

    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/account was created/i))
    expect(storageGetDownloadURL).not.toHaveBeenCalled()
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