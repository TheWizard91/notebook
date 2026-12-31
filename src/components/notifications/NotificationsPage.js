import React, {useEffect, useState} from "react"
import {Link} from "react-router-dom"
import {ArrowLeft} from "lucide-react"
import realtimeDB, {SERVER_TIMESTAMP} from "../../firebase/realtimeDatabase"
import {useAuth} from "../../contexts/AuthContext"
import "../../styles/notificationsPage.css"

const NOTIFICATION_RETENTION_MS = 24 * 60 * 60 * 1000

function NotificationsPage () {
    const {currentUser} = useAuth()
    const [notification, setNotification] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        if (!currentUser?.uid) {
            setNotification(null)
            setError("")
            setLoading(false)
            return undefined
        }

        let isActive = true
        let viewUpdateStarted = false
        let expiryAttemptKey = ""
        let expiryTimer
        setNotification(null)
        setError("")
        setLoading(true)
        const profileRef = realtimeDB.ref(currentUser.uid)

        const expireNotification = (message, viewedAt, time) => {
            const attemptKey = `${message}:${viewedAt}`
            if (expiryAttemptKey === attemptKey) {
                return
            }
            expiryAttemptKey = attemptKey
            setLoading(true)

            profileRef.transaction((profile) => {
                if (profile?.message !== message || profile.messageViewedAt !== viewedAt) {
                    return undefined
                }

                const updatedProfile = {...profile}
                delete updatedProfile.message
                delete updatedProfile.messageRead
                delete updatedProfile.messageViewedAt
                return updatedProfile
            }).then((result) => {
                if (!isActive) {
                    return
                }
                expiryAttemptKey = ""
                if (result.committed) {
                    setNotification(null)
                    setError("")
                }
                setLoading(false)
            }).catch(() => {
                expiryAttemptKey = ""
                if (isActive) {
                    setNotification({message, time})
                    setError("We couldn't remove this expired notification. Please try again later.")
                    setLoading(false)
                }
            })
        }

        const scheduleExpiry = (message, time, viewedAt) => {
            window.clearTimeout(expiryTimer)
            const timeRemaining = viewedAt + NOTIFICATION_RETENTION_MS - Date.now()
            if (timeRemaining <= 0) {
                expireNotification(message, viewedAt, time)
                return
            }
            expiryTimer = window.setTimeout(() => {
                expireNotification(message, viewedAt, time)
            }, timeRemaining)
        }

        const markViewed = (message) => {
            if (viewUpdateStarted) {
                return
            }
            viewUpdateStarted = true
            profileRef.transaction((profile) => {
                if (profile?.message !== message) {
                    return undefined
                }
                return {
                    ...profile,
                    messageRead: true,
                    messageViewedAt: Number.isFinite(profile.messageViewedAt)
                        ? profile.messageViewedAt
                        : SERVER_TIMESTAMP,
                }
            }).catch(() => {
                viewUpdateStarted = false
                if (isActive) {
                    setError("We couldn't mark this notification as read. Please try again.")
                }
            })
        }

        const handleProfileValue = (snapshot) => {
            if (!isActive) {
                return
            }
            const profile = snapshot.val()
            if (!profile?.message) {
                window.clearTimeout(expiryTimer)
                setNotification(null)
                setError("")
                setLoading(false)
                return
            }

            const {message, time, messageViewedAt} = profile
            if (Number.isFinite(messageViewedAt)
                && messageViewedAt + NOTIFICATION_RETENTION_MS <= Date.now()) {
                window.clearTimeout(expiryTimer)
                setError("")
                expireNotification(message, messageViewedAt, time)
                return
            }

            setNotification({message, time})
            setError("")
            setLoading(false)
            if (Number.isFinite(messageViewedAt)) {
                scheduleExpiry(message, time, messageViewedAt)
            }
            if (profile.messageRead !== true || !Number.isFinite(messageViewedAt)) {
                markViewed(message)
            }
        }
        const handleReadError = () => {
            if (isActive) {
                setError("We couldn't load your notifications. Please try again.")
                setLoading(false)
            }
        }

        profileRef.on("value", handleProfileValue, handleReadError)
        return () => {
            isActive = false
            window.clearTimeout(expiryTimer)
            profileRef.off("value", handleProfileValue)
        }
    }, [currentUser?.uid])

    return (
        <main id="notifications_page_container" className="notifications-page">
            <div className="notifications-page__content">
                <header className="notifications-page__header">
                    <p className="notifications-page__eyebrow">Your updates</p>
                    <h1>Notifications</h1>
                    <p className="notifications-page__intro">A little note from your Notebook.</p>
                </header>
                <section className="notifications-page__list" aria-label="Your notifications">
                    {error && <p className="notifications-page__state notifications-page__state--error" role="alert">{error}</p>}
                    {loading && <p className="notifications-page__state" role="status">Loading notifications...</p>}
                    {!loading && !notification && !error && (
                        <p className="notifications-page__state">No notifications yet.</p>
                    )}
                    {notification && (
                        <article className="notifications-page__card" aria-label="Welcome notification">
                            <div className="notifications-page__card-content">
                                <h2>Welcome</h2>
                                <p className="notifications-page__message">{notification.message}</p>
                                {notification.time
                                    ? <time className="notifications-page__date">{notification.time}</time>
                                    : <p className="notifications-page__date">Date unavailable</p>}
                            </div>
                        </article>
                    )}
                </section>
            </div>
            <Link className="notifications-page__back-link" to="/mainpage" aria-label="Back to Notebook">
                <ArrowLeft aria-hidden="true" focusable="false" />
                <span className="notifications-page__back-label">Back to Notebook</span>
            </Link>
        </main>
    )
}

export default NotificationsPage;