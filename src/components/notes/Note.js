import React, {useRef, useState, useEffect} from "react"
import {Button} from "semantic-ui-react"
import {Send} from "lucide-react"
import db from "../../firebase/firestore"
import "../../styles/notebookComponent.css"
import LoadPosts from "./LoadPosts"
import {v4 as uuid} from "uuid"

function Note({u_firstname, u_lastname, u_profile_image, u_id}) {
  const [postText, setPostText] = useState("")
  const [posts, setPosts] = useState([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const deletedPostIds = useRef(new Set())

  useEffect(() => {
    let active = true
    db.collection("posts")
      .get()
      .then((querySnapshot) => {
        const loadedPosts = []
        querySnapshot.forEach((doc) => {
          const post = doc.data()
          const postId = post.post_id || doc.id
          if (post.post != null && post.time != null && !deletedPostIds.current.has(postId)) {
            loadedPosts.push({...post, post_id: postId})
          }
        })
        if (active) {
          setPosts(loadedPosts)
        }
      })
      .catch(() => {
        if (active) {
          setError("Failed to load posts. Please refresh to try again.")
        }
      })

    return () => {
      active = false
    }
  }, [])

  const sendPost = async (event) => {
    event.preventDefault()
    const text = postText.trim()
    if (!text || loading) {
      return
    }

    const time = new Date().toLocaleDateString("en-us", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    })
    const post = {
      post: text,
      time,
      likes: 0,
      favorites: 0,
      post_id: uuid().slice(0, 8),
      firstname: u_firstname,
      lastname: u_lastname,
      profile_image: u_profile_image,
      user_id: u_id,
    }

    setError("")
    setLoading(true)
    try {
      await db.collection("posts").doc(post.post_id).set(post)
      setPosts((current) => [...current, post])
      setPostText("")
    } catch {
      setError("Failed to save your post. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const deletePost = (postId) => {
    deletedPostIds.current.add(postId)
    setPosts((current) => current.filter((post) => post.post_id !== postId))
  }

  return (
    <main className="notebook-layout">
      <section className="notebook-composer" aria-labelledby="notebook-heading">
        <h1 id="notebook-heading">Write what comes to mind!</h1>
        <form onSubmit={sendPost}>
          <label className="notebook-composer__label" htmlFor="notebook-post">
            Your note
          </label>
          <textarea
            id="notebook-post"
            name="message"
            value={postText}
            onChange={(event) => setPostText(event.target.value)}
            placeholder="Type anything..."
            rows="7"
          />
          <Button
            className="notebook-composer__submit"
            disabled={loading || !postText.trim()}
            loading={loading}
            type="submit"
            aria-label="Save note"
          >
            <Send aria-hidden="true" focusable="false" />
            Save note
          </Button>
        </form>
        {error && <div className="ui negative message" role="alert">{error}</div>}
      </section>

      <section className="notebook-feed" aria-labelledby="notebook-feed-heading">
        <h2 id="notebook-feed-heading">Recent notes</h2>
        {posts.length === 0 && !error && <p className="notebook-feed__empty">No notes yet. Write the first one!</p>}
        {posts.map((post) => (
          <div className="notebook-feed__post" key={post.post_id}>
            <LoadPosts
              post={post.post}
              time={post.time}
              post_id={post.post_id}
              likes={post.likes}
              favorites={post.favorites}
              user_id={post.user_id || post.real_user_id || post.temporary_user_id}
              profile_image={post.profile_image || post.profileImage || post.profile_image_uri}
              onDelete={deletePost}
            />
          </div>
        ))}
      </section>
    </main>
  )
}

export default Note