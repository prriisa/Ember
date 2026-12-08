import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"

export default function AuthForm({ mode, onSubmit, error, onClearError, busy }) {
  const [values, setValues] = useState({ name: "", email: "", password: "" })
  const [showPassword, setShowPassword] = useState(false)
  const isRegister = mode === "register"

  const update = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    if (error) onClearError()
  }

  const submit = async (event) => {
    event.preventDefault()
    await onSubmit(values)
  }

  return (
    <form className="lg-form" onSubmit={submit}>
      {isRegister && (
        <label className="lg-field">
          <input
            aria-label="Name"
            autoComplete="name"
            className="lg-input"
            maxLength={50}
            minLength={2}
            name="name"
            onChange={update}
            placeholder="Your name"
            required
            type="text"
            value={values.name}
          />
        </label>
      )}

      <label className="lg-field">
        <input
          aria-label="Email"
          autoComplete="email"
          className="lg-input"
          name="email"
          onChange={update}
          placeholder="Enter your email"
          required
          type="email"
          value={values.email}
        />
      </label>

      <label className="lg-field">
        <span className="lg-input-wrap">
          <input
            aria-label="Password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            className="lg-input lg-input--password"
            minLength={isRegister ? 8 : undefined}
            name="password"
            onChange={update}
            placeholder={isRegister ? "Create a password" : "Enter your password"}
            required
            type={showPassword ? "text" : "password"}
            value={values.password}
          />
          <button
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="lg-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
        {isRegister && <span className="lg-hint">Use at least 8 characters.</span>}
      </label>

      {error && <p className="lg-error" role="alert">{error}</p>}

      <button className="lg-btn" disabled={busy} type="submit">
        {busy
          ? isRegister ? "Creating account..." : "Signing in..."
          : isRegister ? "Create account" : "Sign in"}
      </button>
    </form>
  )
}
