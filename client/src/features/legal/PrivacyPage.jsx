import { Link } from "react-router-dom"
import { Logo } from "../auth/ui/components/AuthParts.jsx"
import PrivacyPolicy from "./PrivacyPolicy.jsx"

export default function PrivacyPage() {
  return (
    <main className="policy-page">
      <Link aria-label="Ember home" to="/"><Logo /></Link>
      <PrivacyPolicy />
      <Link className="policy-back" to="/">Back to Ember</Link>
    </main>
  )
}
