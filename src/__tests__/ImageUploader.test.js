import React from "react"
import {fireEvent, render, screen} from "@testing-library/react"
import ImageUploader from "../components/images/ImageUploader"

describe("ImageUploader", () => {
  it("shows a decorative Lucide upload icon and forwards selected files", () => {
    const onChange = jest.fn()
    const {container} = render(<ImageUploader src="/avatar.png" onChange={onChange} />)
    const uploadIcon = container.querySelector(".image-uploader__upload-icon")
    const imageInput = screen.getByLabelText("Choose profile image")

    expect(uploadIcon).not.toBeNull()
    expect(uploadIcon.getAttribute("aria-hidden")).toBe("true")
    expect(imageInput.getAttribute("accept")).toBe("image/*")
    expect(screen.getByAltText("Profile preview").getAttribute("src")).toBe("/avatar.png")

    fireEvent.change(imageInput, {
      target: {
        files: [new File(["image"], "avatar.png", {type: "image/png"})],
      },
    })

    expect(onChange).toHaveBeenCalled()
  })
})