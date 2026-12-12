import React from "react"
import ReactDOM from "react-dom/client"
import { Provider } from "react-redux"
import { BrowserRouter } from "react-router-dom"
import App from "./App.jsx"
import { store } from "./app/store.js"
import { ThemeProvider } from "./app/theme/ThemeProvider.jsx"
import { applyPreferences } from "./app/preferences.js"
import "./style.css"

applyPreferences()

const favicon = document.createElement("link")
favicon.rel = "icon"
favicon.type = "image/svg+xml"
favicon.href = "/favicon.svg"
document.head.appendChild(favicon)

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ThemeProvider>
    </Provider>
  </React.StrictMode>
)