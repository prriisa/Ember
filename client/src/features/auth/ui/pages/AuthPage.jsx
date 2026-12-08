import { useState } from "react"
import { NavLink } from "react-router-dom"
import { useAuth } from "../../hooks/useAuth.js"
import { Logo } from "../components/AuthParts.jsx"
import AuthForm from "../components/AuthForm.jsx"

export default function AuthPage() {
  const [mode, setMode] = useState("login")
  const [busy, setBusy] = useState(false)
  const { login, register, error, clearError } = useAuth()
  const isRegister = mode === "register"

  const submit = async (values) => {
    setBusy(true)
    try {
      if (isRegister) await register(values)
      else await login({ email: values.email, password: values.password })
    } catch {
      // The error is already available in Redux for the form.
    } finally {
      setBusy(false)
    }
  }

  const switchMode = (nextMode) => {
    clearError()
    setMode(nextMode)
  }

  return (
    <main className="lg-page">
      <section aria-label="About Ember" className="lg-art">
        <NavLink aria-label="Ember home" className="lg-home-link" to="/">
          <Logo />
        </NavLink>
        <div className="lg-art-copy">
          <h2>Think out loud.<br />Ember keeps up.</h2>
          <p>A calm, focused place to ask, build and plan, with every conversation saved.</p>
        </div>
      </section>

      <section aria-labelledby="auth-title" className="lg-main">
        <div className="lg-col">
          <h1 className="lg-title" id="auth-title">
            {isRegister ? "Create your account" : "Welcome back"}
          </h1>
          <p className="lg-sub">
            {isRegister ? "Start chatting with Ember." : "Sign in to continue to Ember."}
          </p>

          <div aria-label="Account type" className="lg-seg" role="tablist">
            <button
              aria-selected={!isRegister}
              onClick={() => switchMode("login")}
              role="tab"
              type="button"
            >
              Sign in
            </button>
            <button
              aria-selected={isRegister}
              onClick={() => switchMode("register")}
              role="tab"
              type="button"
            >
              Create account
            </button>
          </div>

          <AuthForm
            busy={busy}
            error={error}
            key={mode}
            mode={mode}
            onClearError={clearError}
            onSubmit={submit}
          />

          <p className="lg-new">
            {isRegister ? "Already have an account?" : "New to Ember?"}{" "}
            <button
              className="lg-link"
              onClick={() => switchMode(isRegister ? "login" : "register")}
              type="button"
            >
              {isRegister ? "Sign in" : "Create one"}
            </button>
          </p>
        </div>
      </section>
    </main>
  )
}
