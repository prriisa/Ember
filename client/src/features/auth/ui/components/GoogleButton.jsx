/**
 * Server-side Google sign-in: the server handles OAuth and redirects back.
 * The logo is Google's official file, saved as client/public/google-g.png.
 */
export default function GoogleButton() {
  return (
    <a className="lg-google-off flex items-center justify-center gap-2.5" href="/api/v1/auth/google">
      <img alt="" height="18" src="/g-logo.png" width="18" />
      Continue with Google
    </a>
  )
}