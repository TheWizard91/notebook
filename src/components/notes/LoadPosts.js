import React, {useEffect, useState} from "react"
import {Card, Button, Divider, Transition} from "semantic-ui-react"
import {Heart, Pencil, Reply, Star, UserRound, X} from "lucide-react"
import {useNavigate} from "react-router-dom"
import db from "../../firebase/firestore"
import realtimeDB from "../../firebase/realtimeDatabase"
import {doc, updateDoc, deleteDoc} from "firebase/firestore"

function profileImageSource(value) {
    if (typeof value !== "string") {
        return ""
    }

    const source = value.trim()
    return source && !/^(?:null|undefined|placeholder)$/i.test(source) ? source : ""
}

function LoadPosts ({post, time, post_id, likes, favorites, user_id, profile_image, onDelete}) {
    const [visible, setVisibility] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState("")
    const [postInFirestoreDatabase, setPostInFirestoreDatabase] = useState(post)
    const [likesColor, setLikesColor] = useState(likes > 0 ? "active" : "inactive")
    const [favoritesColor, setFavoritesColor] = useState(favorites > 0 ? "active" : "inactive")
    const [authorProfileImage, setAuthorProfileImage] = useState("")
    const [failedProfileImage, setFailedProfileImage] = useState("")
    const docRef = doc(db, "posts", post_id);
    const [editPostClicks, setEditPostClicks] = useState(1)
    const navigate = useNavigate();
    const savedProfileImage = profileImageSource(profile_image)
    const liveProfileImage = profileImageSource(authorProfileImage)
    const displayedProfileImage = [liveProfileImage, savedProfileImage]
        .find((image) => image && image !== failedProfileImage) || ""

    useEffect(() => {
        let active = true
        setAuthorProfileImage("")
        setFailedProfileImage("")
        if (!user_id) {
            return () => {
                active = false
            }
        }

        const profileRef = realtimeDB.ref(user_id)
        const handleProfileUpdate = (snapshot) => {
            if (!active) {
                return
            }
            const profile = snapshot.val() || {}
            setAuthorProfileImage(profile.profileImage || profile.profile_image || profile.profile_image_uri || "")
        }

        profileRef.on("value", handleProfileUpdate, () => {
            if (active) {
                setAuthorProfileImage("")
            }
        })

        return () => {
            active = false
            profileRef.off("value", handleProfileUpdate)
        }
    }, [user_id])

    const handleOnClick = (_, {name}) => {
        switch (name) {
            case "delete":
                handleOnClickDelete();
                break;
            case "likes":
                handleOnClickLikes();
                break;
            case "user":
                handleOnClickUser();
                break;
            default:
                break;
        }
    }
      
    async function handleOnClickDelete () {
        if (isDeleting) {
            return
        }

        setDeleteError("")
        setIsDeleting(true)
        try {
            await deleteDoc(docRef)
            if (onDelete) {
                onDelete(post_id)
            } else {
                setIsDeleting(false)
            }
        } catch {
            setDeleteError("Failed to delete your note. Please try again.")
            setIsDeleting(false)
        }
    }

    const handleOnClickFavorites = () => {
        const isActive = favoritesColor === "active"
        setFavoritesColor(isActive ? "inactive" : "active")
        updateDoc(docRef, {
            favorites: isActive ? 0 : 1
        }, {
            merge:true
        }).then(() => console.log("favorites updated"))
    }

    const handleOnClickLikes = () => {
        const isActive = likesColor === "active"
        setLikesColor(isActive ? "inactive" : "active")
        updateDoc(docRef,{
            likes: isActive ? 0 : 1
        },{
            merge:true
        }).then(() => console.log("likes updated"))
    }

    const editPost = (e) => {
        e.preventDefault()
        setVisibility((current) => !current)
        setEditPostClicks((current) => current+1)
    }

    const handleEditTextChange = (e) =>{
        e.preventDefault()
        if ((editPostClicks%2) === 0){
            setPostInFirestoreDatabase(e.target.value)
        }
        updateDoc(docRef,{
            post:e.target.value
        },{
            merge:true
        }).then(()=>console.log("post updated"))
    }

    const handleReplyPost = (e) => {
        e.preventDefault()
        updateDoc(docRef,{
            post:e.target.value
        },{
            merge:true
        }).then(()=>console.log("post updated"))
    }

    const handleOnClickUser = () => {
        navigate("image-uploader");
    }

    return (
        <Card className="notebook-note-card">
            <div className="notebook-note-card__content">
                <div className="notebook-note-card__topbar">
                    <div className="notebook-note-card__identity">
                        <Button
                            name="user"
                            className="notebook-note-card__icon-button"
                            aria-label="Open image uploader"
                            onClick={handleOnClick}>
                            {displayedProfileImage ? (
                                <img
                                    className="notebook-note-card__profile-image"
                                    src={displayedProfileImage}
                                    alt=""
                                    aria-hidden="true"
                                    onError={() => setFailedProfileImage(displayedProfileImage)}
                                />
                            ) : (
                                <UserRound aria-hidden="true" focusable="false" />
                            )}
                        </Button>
                        <time className="notebook-note-card__time">{time}</time>
                    </div>
                    <div className="notebook-note-card__actions" aria-label="Note actions">
                        <Button
                            name="delete"
                            className="notebook-note-card__icon-button notebook-note-card__icon-button--danger"
                            aria-label="Delete note"
                            disabled={isDeleting}
                            onClick={handleOnClick}>
                            <X aria-hidden="true" focusable="false" />
                        </Button>
                        <button
                            type="button"
                            name="likes"
                            className={`ui button notebook-note-card__icon-button ${likesColor === "active" ? "is-active" : ""}`}
                            aria-label="Like note"
                            aria-pressed={likesColor === "active"}
                            onClick={handleOnClickLikes}>
                            <Heart fill={likesColor === "active" ? "currentColor" : "none"} aria-hidden="true" focusable="false" />
                        </button>
                        <button
                            type="button"
                            name="star"
                            className={`ui button notebook-note-card__icon-button ${favoritesColor === "active" ? "is-active" : ""}`}
                            aria-label="Favorite note"
                            aria-pressed={favoritesColor === "active"}
                            onClick={handleOnClickFavorites}>
                            <Star fill={favoritesColor === "active" ? "currentColor" : "none"} aria-hidden="true" focusable="false" />
                        </button>
                    </div>
                </div>
                {deleteError && <p className="notebook-note-card__error" role="alert">{deleteError}</p>}
                <div className="notebook-note-card__description">
                    {postInFirestoreDatabase}
                </div>
                <Divider className="notebook-note-card__divider" horizontal>
                    Note options
                </Divider>
                <Transition
                    visible={visible}
                    animation="scale"
                    duration={250}>
                    <textarea
                        id="input-element"
                        className="notebook-note-card__editor"
                        value={postInFirestoreDatabase}
                        name="message"
                        onChange={handleEditTextChange}
                        aria-label="Edit note"
                        placeholder="Type anything..." />
                </Transition>
                <div className="notebook-note-card__footer-actions">
                    <Button
                        className="notebook-note-card__text-button"
                        onClick={editPost}
                        aria-label={visible ? "Hide note editor" : "Edit note"}
                        aria-expanded={visible}>
                        <Pencil aria-hidden="true" focusable="false" />
                        {visible ? "Hide" : "Edit"}
                    </Button>
                    <Button
                        className="notebook-note-card__text-button"
                        value={post_id}
                        onClick={handleReplyPost}
                        aria-label="Reply to note">
                        <Reply aria-hidden="true" focusable="false" />
                        Reply
                    </Button>
                </div>
            </div>
        </Card>
    )
}

export default LoadPosts