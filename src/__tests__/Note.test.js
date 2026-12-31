import React from "react"
import {act, fireEvent, render, screen, waitFor} from "@testing-library/react"
import {MemoryRouter} from "react-router-dom"
import Note from "../components/notes/Note"
import db from "../firebase/firestore"
import realtimeDB from "../firebase/realtimeDatabase"
import {deleteDoc, doc as firestoreDoc, updateDoc} from "firebase/firestore"

jest.mock("../firebase/firestore", () => ({
  __esModule: true,
  default: {collection: jest.fn()},
}))

jest.mock("../firebase/realtimeDatabase", () => ({__esModule: true, default: {ref: jest.fn()}}))
jest.mock("../firebase/Storage", () => ({__esModule: true, default: {}}))
jest.mock("../contexts/AuthContext", () => ({
  __esModule: true,
  default: {},
  useAuth: jest.fn(),
}))
jest.mock("../components/auth/LogIn", () => () => null)
jest.mock("uuid", () => ({v4: () => "test-post-id-1234"}))

jest.mock("firebase/firestore", () => ({
  doc: jest.fn(),
  deleteDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
}))

jest.mock("../components/images/ImageUploader", () => () => null)

function renderNote(props = {}) {
  return render(
    <MemoryRouter>
      <Note {...props} />
    </MemoryRouter>
  )
}

function makePost(id, post, likes = 0, favorites = 0, author = {}) {
  return {
    id,
    data: () => ({
      post,
      time: "Mon, Jan 1, 2024",
      post_id: id,
      firstname: "Ada",
      likes,
      favorites,
      ...author,
    }),
  }
}

function setLoadedPosts(...posts) {
  postsCollection.get.mockResolvedValue({
    forEach: (callback) => posts.forEach(callback),
  })
}

function clickDeleteFor(postText) {
  const postCard = screen.getByText(postText).closest(".ui.card")
  fireEvent.click(postCard.querySelector('button[name="delete"]'))
}

const mockSet = jest.fn()
const postsCollection = {
  get: jest.fn(),
  doc: jest.fn(() => ({set: mockSet})),
}
const profileListener = {on: jest.fn(), off: jest.fn()}

describe("Note", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSet.mockResolvedValue(undefined)
    deleteDoc.mockResolvedValue(undefined)
    updateDoc.mockResolvedValue(undefined)
    firestoreDoc.mockImplementation((database, collectionName, id) => ({collectionName, id}))
    postsCollection.doc.mockImplementation(() => ({set: mockSet}))
    realtimeDB.ref.mockReturnValue(profileListener)
    profileListener.on.mockImplementation(() => undefined)
    setLoadedPosts(makePost("existing-post", "Existing note"))
    db.collection.mockReturnValue(postsCollection)
  })

  it("loads existing notes and saves a new note to Firestore", async () => {
    renderNote({
      u_firstname: "Ada",
      u_lastname: "Lovelace",
      u_profile_image: "https://storage.example/ada-profile.png",
      u_id: "user-1",
    })

    expect(await screen.findByText("Existing note")).toBeTruthy()
    fireEvent.change(screen.getByLabelText("Your note"), {
      target: {value: "A new note"},
    })
    fireEvent.click(screen.getByRole("button", {name: "Save note"}))

    expect(postsCollection.doc).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(mockSet).toHaveBeenCalledTimes(1))
    const savedPost = mockSet.mock.calls[0][0]
    expect(savedPost).toMatchObject({
      post: "A new note",
      likes: 0,
      favorites: 0,
      firstname: "Ada",
      lastname: "Lovelace",
      profile_image: "https://storage.example/ada-profile.png",
      user_id: "user-1",
    })
    expect(await screen.findByText("A new note")).toBeTruthy()
    expect(screen.getByText("A new note").closest(".ui.card").querySelector("img").getAttribute("src"))
      .toBe("https://storage.example/ada-profile.png")
    expect(screen.getByLabelText("Your note").value).toBe("")
  })

  it("keeps the note and shows an error when saving fails", async () => {
    mockSet.mockRejectedValue(new Error("write failed"))
    renderNote({u_firstname: "Ada", u_id: "user-1"})

    fireEvent.change(screen.getByLabelText("Your note"), {
      target: {value: "Try again"},
    })
    fireEvent.click(screen.getByRole("button", {name: "Save note"}))

    expect((await screen.findByRole("alert")).textContent).toContain("Failed to save your post")
    expect(screen.getByLabelText("Your note").value).toBe("Try again")
  })

  it("keeps the like, favorite, and edit controls working", async () => {
    renderNote()

    const note = await screen.findByText("Existing note")
    const postCard = note.closest(".ui.card")
    const postReference = {collectionName: "posts", id: "existing-post"}

    expect(screen.getByRole("button", {name: "Save note"}).querySelector("svg.lucide-send[aria-hidden='true']")).toBeTruthy()
    expect(screen.getByRole("button", {name: "Delete note"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Like note"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Favorite note"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Open image uploader"})).toBeTruthy()
    expect(screen.getByRole("button", {name: "Reply to note"})).toBeTruthy()
    expect(postCard.querySelector("button[name='user'] svg.lucide-user-round[aria-hidden='true']")).toBeTruthy()
    expect(postCard.querySelector("button[name='delete'] svg.lucide-x[aria-hidden='true']")).toBeTruthy()
    expect(postCard.querySelector("button[name='likes'] svg.lucide-heart[aria-hidden='true']")).toBeTruthy()
    expect(postCard.querySelector("button[name='star'] svg.lucide-star[aria-hidden='true']")).toBeTruthy()
    expect(screen.getByRole("button", {name: "Edit note"}).querySelector("svg.lucide-pencil[aria-hidden='true']")).toBeTruthy()
    expect(screen.getByRole("button", {name: "Reply to note"}).querySelector("svg.lucide-reply[aria-hidden='true']")).toBeTruthy()

    const likeButton = postCard.querySelector('button[name="likes"]')
    const favoriteButton = postCard.querySelector('button[name="star"]')
    const likeIcon = likeButton.querySelector("svg.lucide-heart")
    const favoriteIcon = favoriteButton.querySelector("svg.lucide-star")
    expect(likeIcon.getAttribute("fill")).toBe("none")
    expect(favoriteIcon.getAttribute("fill")).toBe("none")

    fireEvent.click(likeButton)
    await waitFor(() => expect(updateDoc).toHaveBeenCalledWith(
      postReference,
      {likes: 1},
      {merge: true}
    ))
    expect(likeButton.getAttribute("aria-pressed")).toBe("true")
    expect(likeIcon.getAttribute("fill")).toBe("currentColor")

    fireEvent.click(favoriteButton)
    await waitFor(() => expect(updateDoc).toHaveBeenCalledWith(
      postReference,
      {favorites: 1},
      {merge: true}
    ))
    expect(favoriteButton.getAttribute("aria-pressed")).toBe("true")
    expect(favoriteIcon.getAttribute("fill")).toBe("currentColor")

    fireEvent.click(likeButton)
    await waitFor(() => expect(updateDoc).toHaveBeenCalledWith(
      postReference,
      {likes: 0},
      {merge: true}
    ))
    expect(likeButton.getAttribute("aria-pressed")).toBe("false")
    expect(likeIcon.getAttribute("fill")).toBe("none")

    fireEvent.click(favoriteButton)
    await waitFor(() => expect(updateDoc).toHaveBeenCalledWith(
      postReference,
      {favorites: 0},
      {merge: true}
    ))
    expect(favoriteButton.getAttribute("aria-pressed")).toBe("false")
    expect(favoriteIcon.getAttribute("fill")).toBe("none")

    fireEvent.click(screen.getByRole("button", {name: "Edit note"}))
    const editField = postCard.querySelector("#input-element")
    fireEvent.change(editField, {target: {value: "Edited note"}})

    expect(editField.value).toBe("Edited note")
    await waitFor(() => expect(updateDoc).toHaveBeenCalledWith(
      postReference,
      {post: "Edited note"},
      {merge: true}
    ))
  })

  it("shows and updates the note author's current Firebase profile image", async () => {
    let updateProfile
    setLoadedPosts(makePost("profile-post", "Profile image note", 0, 0, {
      user_id: "author-1",
      profile_image: "https://storage.example/old-profile.png",
    }))
    profileListener.on.mockImplementation((event, callback) => {
      updateProfile = callback
    })
    renderNote()

    const note = await screen.findByText("Profile image note")
    const authorButton = note.closest(".ui.card").querySelector('button[name="user"]')
    const authorImage = authorButton.querySelector("img")
    expect(realtimeDB.ref).toHaveBeenCalledWith("author-1")
    expect(authorImage.getAttribute("src")).toBe("https://storage.example/old-profile.png")

    act(() => updateProfile({val: () => ({profileImage: "https://storage.example/current-profile.png"})}))
    await waitFor(() => expect(authorButton.querySelector("img").getAttribute("src")).toBe("https://storage.example/current-profile.png"))

    act(() => updateProfile({val: () => ({profile_image_uri: "https://storage.example/new-profile.png"})}))
    await waitFor(() => expect(authorButton.querySelector("img").getAttribute("src")).toBe("https://storage.example/new-profile.png"))
  })

  it("falls back to the saved post image and then the icon when an image is unavailable", async () => {
    setLoadedPosts(makePost("profile-post", "Fallback image note", 0, 0, {
      user_id: "author-1",
      profile_image: "https://storage.example/saved-profile.png",
    }))
    profileListener.on.mockImplementation((event, callback, onError) => {
      onError(new Error("permission denied"))
    })
    renderNote()

    const note = await screen.findByText("Fallback image note")
    const authorButton = note.closest(".ui.card").querySelector('button[name="user"]')
    const authorImage = authorButton.querySelector("img")
    expect(authorImage.getAttribute("src")).toBe("https://storage.example/saved-profile.png")

    fireEvent.error(authorImage)

    await waitFor(() => expect(authorButton.querySelector("img")).toBeNull())
    expect(authorButton.querySelector("svg.lucide-user-round")).toBeTruthy()
  })

  it("cleans up the Firebase profile listener when the note card unmounts", async () => {
    setLoadedPosts(makePost("profile-post", "Listener cleanup note", 0, 0, {user_id: "author-1"}))
    const view = renderNote()

    await screen.findByText("Listener cleanup note")
    const listener = profileListener.on.mock.calls[0][1]
    view.unmount()

    expect(profileListener.off).toHaveBeenCalledWith("value", listener)
  })

  it("unlikes and unfavorites notes that were already selected", async () => {
    setLoadedPosts(makePost("selected-post", "Selected note", 1, 1))
    renderNote()

    const selectedNote = await screen.findByText("Selected note")
    const postCard = selectedNote.closest(".ui.card")
    const likeButton = postCard.querySelector('button[name="likes"]')
    const favoriteButton = postCard.querySelector('button[name="star"]')

    expect(likeButton.getAttribute("aria-pressed")).toBe("true")
    expect(likeButton.querySelector("svg.lucide-heart").getAttribute("fill")).toBe("currentColor")
    expect(favoriteButton.getAttribute("aria-pressed")).toBe("true")
    expect(favoriteButton.querySelector("svg.lucide-star").getAttribute("fill")).toBe("currentColor")

    fireEvent.click(likeButton)
    fireEvent.click(favoriteButton)

    await waitFor(() => {
      expect(updateDoc).toHaveBeenCalledWith(
        {collectionName: "posts", id: "selected-post"},
        {likes: 0},
        {merge: true}
      )
      expect(updateDoc).toHaveBeenCalledWith(
        {collectionName: "posts", id: "selected-post"},
        {favorites: 0},
        {merge: true}
      )
    })
    expect(likeButton.getAttribute("aria-pressed")).toBe("false")
    expect(likeButton.querySelector("svg.lucide-heart").getAttribute("fill")).toBe("none")
    expect(favoriteButton.getAttribute("aria-pressed")).toBe("false")
    expect(favoriteButton.querySelector("svg.lucide-star").getAttribute("fill")).toBe("none")
  })

  it("removes a note from the feed after Firestore confirms deletion", async () => {
    let confirmDelete
    deleteDoc.mockImplementation(() => new Promise((resolve) => {
      confirmDelete = resolve
    }))
    setLoadedPosts(
      makePost("existing-post", "Existing note"),
      makePost("other-post", "Another note")
    )
    renderNote()

    expect(await screen.findByText("Existing note")).toBeTruthy()
    clickDeleteFor("Existing note")

    await waitFor(() => expect(deleteDoc).toHaveBeenCalledWith({collectionName: "posts", id: "existing-post"}))
    expect(screen.getByText("Existing note")).toBeTruthy()
    expect(screen.getByText("Existing note").closest(".ui.card").querySelector('button[name="delete"]').disabled).toBe(true)
    confirmDelete()
    await waitFor(() => expect(screen.queryByText("Existing note")).toBeNull())
    expect(screen.getByText("Another note")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Your note"), {
      target: {value: "Added after deleting"},
    })
    fireEvent.click(screen.getByRole("button", {name: "Save note"}))
    expect(await screen.findByText("Added after deleting")).toBeTruthy()
  })

  it("keeps a note visible and allows retry when deletion fails", async () => {
    deleteDoc.mockRejectedValueOnce(new Error("delete failed"))
    renderNote()

    expect(await screen.findByText("Existing note")).toBeTruthy()
    clickDeleteFor("Existing note")

    expect((await screen.findByRole("alert")).textContent).toContain("Failed to delete your note")
    expect(screen.getByText("Existing note")).toBeTruthy()

    clickDeleteFor("Existing note")
    await waitFor(() => expect(screen.queryByText("Existing note")).toBeNull())
    expect(deleteDoc).toHaveBeenCalledTimes(2)
  })

  it("does not restore a deleted note when the initial load finishes later", async () => {
    let finishInitialLoad
    const forEachInitialPost = jest.fn()
    postsCollection.get.mockReturnValueOnce(new Promise((resolve) => {
      finishInitialLoad = resolve
    }))
    renderNote({u_firstname: "Ada", u_id: "user-1"})

    fireEvent.change(screen.getByLabelText("Your note"), {
      target: {value: "Quick note"},
    })
    fireEvent.click(screen.getByRole("button", {name: "Save note"}))
    expect(await screen.findByText("Quick note")).toBeTruthy()

    clickDeleteFor("Quick note")
    await waitFor(() => expect(screen.queryByText("Quick note")).toBeNull())

    finishInitialLoad({
      forEach: (callback) => {
        callback(makePost("test-pos", "Quick note"))
        forEachInitialPost()
      },
    })
    await waitFor(() => expect(forEachInitialPost).toHaveBeenCalled())
    expect(screen.queryByText("Quick note")).toBeNull()
  })
})