import React from 'react';
import {render, screen} from "@testing-library/react"
import App from '../App';

jest.mock("../contexts/AuthContext", () => ({
  AuthProvider: ({children}) => children,
  useAuth: () => ({currentUser: null, login: jest.fn()}),
}))
jest.mock("../firebase/firebase", () => ({__esModule: true, default: {}}))
jest.mock("../firebase/firestore", () => ({__esModule: true, default: {collection: jest.fn()}}))
jest.mock("../firebase/realtimeDatabase", () => ({__esModule: true, default: {ref: jest.fn()}}))
jest.mock("../firebase/Storage", () => ({__esModule: true, default: {}}))

it("renders the login screen for a signed-out visitor", () => {
  render(<App />)

  expect(screen.getByRole("heading", {name: "Log In"})).toBeTruthy()
})
