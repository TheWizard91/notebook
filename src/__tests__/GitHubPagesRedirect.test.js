import fs from "fs"
import path from "path"
import vm from "vm"

const notFoundPage = fs.readFileSync(
  path.resolve(__dirname, "../../public/404.html"),
  "utf8"
)
const redirectScript = notFoundPage.match(/<script>([\s\S]*?)<\/script>/i)[1]

function runRedirect(pathname, search = "", hash = "") {
  const replace = jest.fn()
  const location = {pathname, search, hash, replace}

  vm.runInNewContext(redirectScript, {window: {location}})

  return replace
}

describe("GitHub Pages legacy-route redirect", () => {
  test.each([
    "/login",
    "/signup",
    "/forgot-password",
    "/note",
    "/new",
    "/notifications-page",
    "/images",
    "/image-uploader",
    "/dashboard",
    "/update-profile",
    "/mainpage",
  ])("redirects the old %s route to a hash URL", (route) => {
    const replace = runRedirect(`/notebook${route}`)

    expect(replace).toHaveBeenCalledWith(`/notebook/#${route}`)
  })

  it("preserves query strings and fragments and accepts a trailing slash", () => {
    const replace = runRedirect(
      "/notebook/update-profile/",
      "?tab=profile",
      "#photo"
    )

    expect(replace).toHaveBeenCalledWith(
      "/notebook/#/update-profile?tab=profile#photo"
    )
  })

  it.each([
    "/notebook/unknown-page",
    "/notebook/static/js/missing.js",
    "/another-project/update-profile",
  ])("does not redirect an unknown or non-app path: %s", (pathname) => {
    const replace = runRedirect(pathname)

    expect(replace).not.toHaveBeenCalled()
  })

  it("provides a link back to Notebook when the route cannot be redirected", () => {
    expect(notFoundPage).toContain('href="/notebook/#/"')
  })
})