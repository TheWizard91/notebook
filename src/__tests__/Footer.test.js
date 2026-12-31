import React from "react"
import {render, screen} from "@testing-library/react"
import Footer from "../components/shared/Footer"

describe("Footer", () => {
  it("keeps the social links accessible and renders decorative Lucide icons", () => {
    const {container} = render(<Footer />)

    expect(screen.getByRole("link", {name: "Checkout my LinkedIn."}).getAttribute("href"))
      .toBe("https://www.linkedin.com/in/emmanuel-kofi-agyapong-783807bb/")
    expect(screen.getByRole("link", {name: "Checkout my Github repos."}).getAttribute("href"))
      .toBe("https://github.com/TheWizard91")
    expect(screen.getByRole("link", {name: "Send me an email."})).toBeTruthy()

    const icons = container.querySelectorAll(".notebook-footer__button > svg")
    expect(icons).toHaveLength(3)
    expect(Array.from(icons).every((icon) => icon.getAttribute("aria-hidden") === "true")).toBe(true)
  })
})