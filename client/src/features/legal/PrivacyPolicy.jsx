const SECTIONS = [
  ["Scope", ["This policy explains what information Ember handles when you create an account and use the chat service, why it is used, and the choices you have."]],
  ["Information we collect", [
    "Account details: your name, email address and, if you register with one, your password.",
    "Google sign-in: if you choose it, Google sends Ember a signed token containing basic profile details such as your name, email address and profile picture link. Ember does not receive your Google password.",
    "Chat content: the messages you send, the replies you receive, conversation titles and timestamps.",
    "Technical information: data a web server normally receives, such as IP address, browser type and request times, plus usage counts for daily limits."
  ]],
  ["How information is used", [
    "To create and secure your account and keep you signed in.",
    "To generate replies and show your chat history.",
    "To apply usage limits, prevent abuse, fix faults and meet legal obligations."
  ]],
  ["AI processing", ["Your messages, and earlier messages needed for context, may be sent to third-party AI model providers to generate replies. Replies can be wrong, so check important information."]],
  ["Sharing", ["Information may be shared with providers that help run the service (such as hosting, database, sign-in and AI providers), when the law requires it, to protect users or the service, or as part of a transfer of the service to a new operator."]],
  ["Cookies and browser storage", [
    "A cookie keeps you signed in.",
    "Your theme, appearance settings, display name, profile picture, chat renames and pins are saved in your browser. Clearing site data removes them."
  ]],
  ["Retention and deletion", ["Chats are kept until you delete them or your account is removed. Deleting a chat removes it from your history; copies may remain for a limited time in backups or server logs. To delete your account, contact the operator of this Ember service."]],
  ["Security", ["Reasonable measures are used to protect information, but no online service can guarantee complete security. Do not put passwords, payment details, government ID numbers or other highly sensitive information in chats."]],
  ["Your rights", ["Depending on where you live, you may be able to ask for a copy of your information, correct it, delete it, restrict or object to its use, or withdraw consent. Contact the operator of this service to make a request."]],
  ["Children", ["Ember is not intended for children under 13, or the higher minimum age that applies where you live."]],
  ["Processing in other countries", ["Service providers may process information outside your country."]],
  ["Changes and contact", ["This policy may be updated, and the date above will change when it is. Send questions to the operator of this Ember service."]]
]

export default function PrivacyPolicy() {
  return (
    <article className="policy">
      <h3>Privacy policy</h3>
      <p className="policy-date">Last updated: 12 December 2026</p>
      {SECTIONS.map(([title, lines]) => (
        <section key={title}>
          <h4>{title}</h4>
          {lines.map((line) => <p key={line}>{line}</p>)}
        </section>
      ))}
    </article>
  )
}
