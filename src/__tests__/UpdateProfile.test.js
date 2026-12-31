import React from "react"
import {fireEvent, render, screen, waitFor} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import {MemoryRouter} from "react-router-dom"
import UpdateProfile from "../components/profile/UpdateProfile"
import {useAuth} from "../contexts/AuthContext"
import db from "../firebase/firestore"
import realtimeDB from "../firebase/realtimeDatabase"
import storage from "../firebase/Storage"

jest.mock("../contexts/AuthContext", () => ({useAuth: jest.fn()}))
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
const realtimeUpdate = jest.fn()
const updateEmail = jest.fn()
const updatePassword = jest.fn()
const storageChild = jest.fn()
const storagePut = jest.fn()
const downloadURL = jest.fn()
const createObjectURL = jest.fn(() => "blob:profile-preview")
const revokeObjectURL = jest.fn()

function selectImage(input, file) {
  userEvent.upload(input, file)
}

describe("UpdateProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    createObjectURL.mockReturnValue("blob:profile-preview")
    Object.defineProperty(URL, "createObjectURL", {configurable: true, value: createObjectURL})
    Object.defineProperty(URL, "revokeObjectURL", {configurable: true, value: revokeObjectURL})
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
          profileImage: "https://storage.example/current.png",
          password: "legacy-secret",
        }),
      }),
      update: realtimeUpdate,
    })
    realtimeUpdate.mockResolvedValue(undefined)
    storage.ref.mockReturnValue({child: storageChild})
    storageChild.mockReturnValue({put: storagePut})
    storagePut.mockResolvedValue({ref: {getDownloadURL: downloadURL}})
    downloadURL.mockResolvedValue("https://storage.example/profile.png")
    updateEmail.mockResolvedValue(undefined)
    updatePassword.mockResolvedValue(undefined)
    useAuth.mockReturnValue({
      currentUser: {uid: "user-1", email: "ada@example.com"},
      updateEmail,
      updatePassword,
    })
  })

  it("renders the modern settings sections and notebook return link", async () => {
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)

    expect(screen.getByRole("heading", {name: "Profile settings", level: 1})).toBeTruthy()
    expect(screen.getByRole("heading", {name: "Profile details", level: 2})).toBeTruthy()
    expect(screen.getByRole("heading", {name: "Profile photo", level: 2})).toBeTruthy()
    expect(screen.getByRole("heading", {name: "Sign-in security", level: 2})).toBeTruthy()
    expect(screen.getByRole("link", {name: "Back to notebook"}).getAttribute("href")).toBe("/mainpage")
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))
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
    expect(profileSet.mock.calls[0][0].profileImage).toBe("https://storage.example/current.png")
    expect(profileSet.mock.calls[0][0]).not.toHaveProperty("password")
    expect(realtimeUpdate.mock.calls[0][0]).not.toHaveProperty("password")
    expect(updatePassword).not.toHaveBeenCalled()
    expect(storagePut).not.toHaveBeenCalled()
  })

  it("uses the authenticated email instead of a stale profile email", async () => {
    realtimeDB.ref.mockReturnValue({
      get: () => Promise.resolve({
        exists: () => true,
        val: () => ({firstName: "Ada", lastName: "Lovelace", email: "old@example.com"}),
      }),
      update: realtimeUpdate,
    })
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)

    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))
    expect(screen.getByLabelText("Email").value).toBe("ada@example.com")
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

  it("previews and uploads a selected profile image and saves its URL", async () => {
    const view = render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))

    const file = new File(["image data"], "portrait.png", {type: "image/png"})
    const imageInput = screen.getByLabelText("Profile image")
    selectImage(imageInput, file)
    expect(imageInput.files[0]).toBe(file)
    expect(createObjectURL).toHaveBeenCalledWith(file)

    const preview = await screen.findByRole("img", {name: "Profile preview"})
    expect(preview.getAttribute("src")).toBe("blob:profile-preview")
    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    await waitFor(() => expect(profileSet).toHaveBeenCalled())
    expect(storage.ref).toHaveBeenCalledTimes(1)
    expect(storageChild).toHaveBeenCalledWith(expect.stringMatching(/^profile-images\/user-1\//))
    expect(storagePut).toHaveBeenCalledWith(file, {contentType: "image/png"})
    expect(profileSet.mock.calls[0][0]).toMatchObject({
      profileImage: "https://storage.example/profile.png",
      profile_image: "https://storage.example/profile.png",
      profile_image_uri: "https://storage.example/profile.png",
    })
    expect(realtimeUpdate.mock.calls[0][0]).toMatchObject({profileImage: "https://storage.example/profile.png"})
    view.unmount()
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:profile-preview")
  })

  it("rejects unsupported and oversized profile images", async () => {
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))

    const input = screen.getByLabelText("Profile image")
    selectImage(input, new File(["text"], "notes.txt", {type: "text/plain"}))
    expect(screen.getByRole("alert").textContent).toMatch(/choose a supported image/i)

    const tooLargeImage = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.png", {type: "image/png"})
    selectImage(input, tooLargeImage)
    expect(screen.getByRole("alert").textContent).toMatch(/5 mb/i)
    expect(storagePut).not.toHaveBeenCalled()
  })

  it("keeps profile writes untouched when an image upload fails", async () => {
    storagePut.mockRejectedValueOnce(new Error("Storage unavailable"))
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))
    selectImage(screen.getByLabelText("Profile image"), new File(["image data"], "portrait.png", {type: "image/png"}))

    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    expect((await screen.findByRole("alert")).textContent).toMatch(/could not upload your profile image/i)
    expect(profileSet).not.toHaveBeenCalled()
    expect(realtimeUpdate).not.toHaveBeenCalled()
  })

  it("reuses an uploaded URL when profile writes fail and the user retries", async () => {
    realtimeUpdate.mockRejectedValueOnce(new Error("Realtime Database unavailable"))
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))
    selectImage(screen.getByLabelText("Profile image"), new File(["image data"], "portrait.png", {type: "image/png"}))

    fireEvent.click(screen.getByRole("button", {name: "Update"}))
    await screen.findByRole("alert")
    expect(screen.getByRole("alert").textContent).toMatch(/realtime database/i)
    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    await waitFor(() => expect(profileSet).toHaveBeenCalledTimes(2))
    expect(storagePut).toHaveBeenCalledTimes(1)
    expect(profileSet.mock.calls[1][0].profileImage).toBe("https://storage.example/profile.png")
  })

  it("reports a safe Firebase code when the sign-in email update fails", async () => {
    updateEmail.mockRejectedValueOnce({code: "auth/requires-recent-login", message: "Do not expose this"})
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))
    fireEvent.change(screen.getByLabelText("Email"), {target: {value: "augusta@example.com"}})

    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    const alert = await screen.findByRole("alert")
    expect(alert.textContent).toMatch(/sign-in email/i)
    expect(alert.textContent).toContain("auth/requires-recent-login")
    expect(alert.textContent).not.toContain("Do not expose this")
    expect(profileSet).not.toHaveBeenCalled()
    expect(realtimeUpdate).not.toHaveBeenCalled()
  })

  it("reports a Firestore failure and does not repeat successful authentication updates on retry", async () => {
    profileSet.mockRejectedValueOnce({code: "permission-denied", message: "Do not expose this"})
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))
    fireEvent.change(screen.getByLabelText("Email"), {target: {value: "augusta@example.com"}})
    fireEvent.change(screen.getByLabelText("New password"), {target: {value: "new-secret"}})
    fireEvent.change(screen.getByLabelText("Confirm new password"), {target: {value: "new-secret"}})

    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    const alert = await screen.findByRole("alert")
    expect(alert.textContent).toMatch(/firestore/i)
    expect(alert.textContent).toContain("firestore/permission-denied")
    expect(alert.textContent).not.toContain("Do not expose this")
    expect(updateEmail).toHaveBeenCalledTimes(1)
    expect(updatePassword).toHaveBeenCalledTimes(1)
    expect(realtimeUpdate).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    await waitFor(() => expect(profileSet).toHaveBeenCalledTimes(2))
    expect(updateEmail).toHaveBeenCalledTimes(1)
    expect(updatePassword).toHaveBeenCalledTimes(1)
    expect(realtimeUpdate).toHaveBeenCalledTimes(1)
  })

  it("identifies a Realtime Database failure after the Firestore profile was saved", async () => {
    realtimeUpdate.mockRejectedValueOnce({code: "PERMISSION_DENIED", message: "Do not expose this"})
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)
    await waitFor(() => expect(screen.getByLabelText("Firstname").value).toBe("Ada"))

    fireEvent.click(screen.getByRole("button", {name: "Update"}))

    const alert = await screen.findByRole("alert")
    expect(alert.textContent).toMatch(/firestore profile was saved/i)
    expect(alert.textContent).toMatch(/realtime database/i)
    expect(alert.textContent).toContain("realtime-database/permission-denied")
    expect(alert.textContent).not.toContain("Do not expose this")
    expect(profileSet).toHaveBeenCalledTimes(1)
  })

  it("keeps submission disabled until the existing profile has loaded", async () => {
    let resolveProfile
    realtimeDB.ref.mockReturnValue({
      get: () => new Promise((resolve) => { resolveProfile = resolve }),
      update: realtimeUpdate,
    })
    render(<MemoryRouter><UpdateProfile /></MemoryRouter>)

    expect(screen.getByRole("button", {name: "Update"}).disabled).toBe(true)
    resolveProfile({
      exists: () => true,
      val: () => ({firstName: "Ada", lastName: "Lovelace", email: "ada@example.com"}),
    })
    await waitFor(() => expect(screen.getByRole("button", {name: "Update"}).disabled).toBe(false))
  })
})