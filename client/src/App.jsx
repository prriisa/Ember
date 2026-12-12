import { useEffect, useRef, useState } from "react"
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import ChatPage from "./features/conversation/ui/pages/ChatPage.jsx"
import { useAuth } from "./features/auth/hooks/useAuth.js"
import AuthPage from "./features/auth/ui/pages/AuthPage.jsx"
import LogoutPage from "./features/auth/ui/pages/LogoutPage.jsx"
import PrivacyPage from "./features/legal/PrivacyPage.jsx"
import AppLoader from "./features/auth/ui/AppLoader.jsx"

export default function App() {
  const { status, restoreSession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const initialRouteHandled = useRef(false)
  // `ready` flips once, after the first session check. Login/register later set status back to
  // "loading", but that must not unmount the auth page or bring the loader back.
  const [ready, setReady] = useState(false)
  const [loaderDone, setLoaderDone] = useState(false)

  useEffect(() => {
    restoreSession()
  }, [restoreSession])


  useEffect(() => {
    if (status === "authenticated" && !initialRouteHandled.current) {
      initialRouteHandled.current = true
      if (location.pathname.startsWith("/conversation/") && location.pathname !== "/conversation/new") {
        navigate("/conversation/new", { replace: true })
      }
    }
  }, [location.pathname, navigate, status])

  useEffect(() => {
    if (status !== "loading") setReady(true)
  }, [status])

  return (
    <>
      {ready && (
        <Routes>
          <Route path="/auth" element={status === "authenticated" ? <Navigate to="/conversation/new" replace /> : <AuthPage />} />
          <Route path="/register" element={status === "authenticated" ? <Navigate to="/conversation/new" replace /> : <AuthPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/logout" element={status === "authenticated" ? <LogoutPage /> : <Navigate to="/" replace />} />
          <Route path="/" element={status === "authenticated" ? <Navigate to="/conversation/new" replace /> : <AuthPage />} />
          <Route path="/conversation/:conversationId" element={status === "authenticated" ? <ChatPage /> : <Navigate to="/auth" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
      {!loaderDone && <AppLoader onDone={() => setLoaderDone(true)} ready={ready} />}
    </>
  )
}