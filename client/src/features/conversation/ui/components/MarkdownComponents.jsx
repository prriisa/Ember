import { useEffect, useState } from "react"
import { Check, Copy, X } from "lucide-react"
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter"
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript"
import jsx from "react-syntax-highlighter/dist/esm/languages/prism/jsx"
import typescript from "react-syntax-highlighter/dist/esm/languages/prism/typescript"
import tsx from "react-syntax-highlighter/dist/esm/languages/prism/tsx"
import python from "react-syntax-highlighter/dist/esm/languages/prism/python"
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash"
import json from "react-syntax-highlighter/dist/esm/languages/prism/json"
import markup from "react-syntax-highlighter/dist/esm/languages/prism/markup"
import css from "react-syntax-highlighter/dist/esm/languages/prism/css"
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql"
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism"

SyntaxHighlighter.registerLanguage("javascript", javascript)
SyntaxHighlighter.registerLanguage("jsx", jsx)
SyntaxHighlighter.registerLanguage("typescript", typescript)
SyntaxHighlighter.registerLanguage("tsx", tsx)
SyntaxHighlighter.registerLanguage("python", python)
SyntaxHighlighter.registerLanguage("bash", bash)
SyntaxHighlighter.registerLanguage("json", json)
SyntaxHighlighter.registerLanguage("markup", markup)
SyntaxHighlighter.registerLanguage("css", css)
SyntaxHighlighter.registerLanguage("sql", sql)

const languageLabels = {
  js: "JavaScript",
  jsx: "JSX",
  ts: "TypeScript",
  tsx: "TSX",
  py: "Python",
  python: "Python",
  sh: "Shell",
  bash: "Bash",
  json: "JSON",
  html: "HTML",
  css: "CSS",
  sql: "SQL"
}

const languageAliases = {
  js: "javascript",
  py: "python",
  sh: "bash",
  html: "markup"
}

const registeredLanguages = new Set([
  "javascript",
  "jsx",
  "typescript",
  "tsx",
  "python",
  "bash",
  "json",
  "markup",
  "css",
  "sql"
])

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Fall back when clipboard permission is unavailable.
    }
  }

  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.style.position = "fixed"
  textarea.style.opacity = "0"
  document.body.appendChild(textarea)

  try {
    textarea.select()
    if (!document.execCommand("copy")) throw new Error("Copy command failed.")
  } finally {
    textarea.remove()
  }
}

function CodeBlock({ language = "", code = "" }) {
  const [copyState, setCopyState] = useState("idle")
  const languageKey = language.toLowerCase()
  const registeredLanguage = languageAliases[languageKey] || languageKey
  const label = languageLabels[languageKey] || language || "text"
  const canHighlight = registeredLanguages.has(registeredLanguage)

  useEffect(() => {
    if (copyState === "idle") return undefined

    const timeout = setTimeout(() => setCopyState("idle"), 1600)
    return () => clearTimeout(timeout)
  }, [copyState])

  const handleCopy = async () => {
    try {
      await copyText(code)
      setCopyState("copied")
    } catch {
      setCopyState("failed")
    }
  }

  const buttonLabel = copyState === "copied"
    ? "Copied"
    : copyState === "failed"
      ? "Copy failed"
      : "Copy"

  return (
    <div className="code-block">
      <div className="code-head">
        <span className="code-lang">{label}</span>
        <button
          aria-label={buttonLabel === "Copy" ? "Copy code" : buttonLabel}
          className="code-copy"
          onClick={handleCopy}
          title={buttonLabel}
          type="button"
        >
          {copyState === "copied" ? <Check size={14} /> : copyState === "failed" ? <X size={14} /> : <Copy size={14} />}
        </button>
      </div>
      <div className="code-body">
        {canHighlight ? (
          <SyntaxHighlighter
            codeTagProps={{ style: { fontFamily: "inherit" } }}
            customStyle={{
              margin: 0,
              padding: "16px 18px",
              background: "transparent",
              fontSize: "13.5px",
              lineHeight: 1.65
            }}
            language={registeredLanguage}
            style={vscDarkPlus}
          >
            {code}
          </SyntaxHighlighter>
        ) : (
          <pre><code>{code}</code></pre>
        )}
      </div>
    </div>
  )
}

export const markdownComponents = {
  pre({ children }) {
    const child = Array.isArray(children) ? children[0] : children
    const className = child?.props?.className || ""
    const language = /language-([\w-]+)/.exec(className)?.[1] || ""
    const code = String(child?.props?.children ?? "").replace(/\n$/, "")
    return <CodeBlock code={code} language={language} />
  },

  code({ className, children }) {
    return (
      <code className={className || "inline-code"}>
        {children}
      </code>
    )
  },

  a({ href, children }) {
    const external = /^https?:\/\//.test(href || "")
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    )
  },

  table({ children }) {
    return (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    )
  },

  img({ src, alt }) {
    return <img alt={alt || ""} className="md-img" loading="lazy" src={src} />
  }
}
