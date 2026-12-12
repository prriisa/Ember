import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"

/** Email first, then password (and name when registering). */
export default function AuthForm({ mode, onSubmit, error, onClearError, busy }) {
  const [values, setValues] = useState({ name: "", email: "", password: "" })
  const [askPassword, setAskPassword] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const isRegister = mode === "register"

  const update = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    if (error) onClearError()
  }

  const submit = (event) => {
    event.preventDefault()
    if (!askPassword) setAskPassword(true)
    else onSubmit(values)
  }

  return (
    <form className="lg-form" onSubmit={submit}>
      <input aria-label="Email" autoComplete="email" className="lg-input" name="email" onChange={update} placeholder="Enter your email" required type="email" value={values.email} />

      {askPassword && isRegister && (
        <input aria-label="Name" autoComplete="name" autoFocus className="lg-input" maxLength={50} minLength={2} name="name" onChange={update} placeholder="Your name" required value={values.name} />
      )}

      {askPassword && (
        <span className="lg-input-wrap">
          <input
            aria-label="Password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            autoFocus={!isRegister}
            className="lg-input lg-input--password"
            minLength={isRegister ? 8 : undefined}
            name="password"
            onChange={update}
            placeholder={isRegister ? "Create a password (8+ characters)" : "Enter your password"}
            required
            type={showPassword ? "text" : "password"}
            value={values.password}
          />
          <button aria-label={showPassword ? "Hide password" : "Show password"} className="lg-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
      )}

      {error && <p className="lg-error" role="alert">{error}</p>}

      <button className="lg-btn" disabled={busy} type="submit">
        {busy ? "Please wait..." : !askPassword ? "Continue with email" : isRegister ? "Create account" : "Sign in"}
      </button>
    </form>
  )
}