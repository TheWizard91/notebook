import React from "react"
import {fireEvent, render, screen, waitFor} from "@testing-library/react"
import Note from "../components/notes/Note"
import db from "../firebase/firestore"

jest.mock("../firebase/firestore", () => ({
  __esModule: true,
  default: {collection: jest.fn()},
}))

jest.mock("../firebase/realtimeDatabase", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/Storage", () => ({__esModule: true, default: {}}))
jest.mock("../contexts/AuthContext", () => ({
  __esModule: true,
  default: {},
  useAuth: jest.fn(),
}))
jest.mock("../components/auth/LogIn", () => () => null)
jest.mock("uuid", () => ({v4: () => "test-post-id-1234"}))

jest.mock("../components/notes/LoadPosts", () => {
  const React = require("react")
  return ({post, current_user_firstname}) =>
    React.createElement("article", null, `${current_user_firstname || "Someone"}: ${post}`)
})

const mockSet = jest.fn()
const postsCollection = {
  get: jest.fn(),
  doc: jest.fn(() => ({set: mockSet})),
}

describe("Note", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSet.mockResolvedValue(undefined)
    postsCollection.doc.mockImplementation(() => ({set: mockSet}))
    postsCollection.get.mockResolvedValue({
      forEach: (callback) => callback({
        id: "existing-post",
        data: () => ({
          post: "Existing note",
          time: "Mon, Jan 1, 2024",
          post_id: "existing-post",
          firstname: "Ada",
          likes: 0,
          favorites: 0,
        }),
      }),
    })
    db.collection.mockReturnValue(postsCollection)
  })

  it("loads existing notes and saves a new note to Firestore", async () => {
    render(<Note u_firstname="Ada" u_lastname="Lovelace" u_id="user-1" />)

    expect(await screen.findByText("Ada: Existing note")).toBeTruthy()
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
      user_id: "user-1",
    })
    expect(await screen.findByText("Ada: A new note")).toBeTruthy()
    expect(screen.getByLabelText("Your note").value).toBe("")
  })

  it("keeps the note and shows an error when saving fails", async () => {
    mockSet.mockRejectedValue(new Error("write failed"))
    render(<Note u_firstname="Ada" u_id="user-1" />)

    fireEvent.change(screen.getByLabelText("Your note"), {
      target: {value: "Try again"},
    })
    fireEvent.click(screen.getByRole("button", {name: "Save note"}))

    expect((await screen.findByRole("alert")).textContent).toContain("Failed to save your post")
    expect(screen.getByLabelText("Your note").value).toBe("Try again")
  })
})