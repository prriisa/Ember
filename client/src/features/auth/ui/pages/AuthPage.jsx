import { useEffect, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { useAuth } from "../../hooks/useAuth.js"
import { Logo } from "../components/AuthParts.jsx"
import AuthForm from "../components/AuthForm.jsx"
import GoogleButton from "../components/GoogleButton.jsx"

export default function AuthPage() {
  const isRegister = useLocation().pathname === "/register"
  const [busy, setBusy] = useState(false)
  const { login, register, error, clearError } = useAuth()

  useEffect(() => { clearError() }, [clearError, isRegister])

  const submit = async (values) => {
    setBusy(true)
    try {
      if (isRegister) await register(values)
      else await login({ email: values.email, password: values.password })
    } catch {
      // The error is already in Redux and shown by the form.
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="lg-page">
      <header className="lg-top">
        <Link aria-label="Ember home" to="/"><Logo /></Link>
      </header>

      <div className="lg-col">
        <h1 className="lg-title" style={{ marginBottom: 28 }}>Think out loud.</h1>

        <div className="lg-card">
          <GoogleButton />
          <div aria-hidden="true" className="lg-or"><span>or</span></div>
          <AuthForm busy={busy} error={error} key={isRegister ? "register" : "login"} mode={isRegister ? "register" : "login"} onClearError={clearError} onSubmit={submit} />
          <p className="lg-legal">By continuing, you acknowledge our <Link to="/privacy">Privacy Policy</Link>.</p>
        </div>

        <p className="lg-new">
          {isRegister ? "Already have an account?" : "New to Ember?"}{" "}
          <Link className="lg-link" to={isRegister ? "/auth" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
        </p>
      </div>
    </main>
  )
}