import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"
import { App } from "./App"
import { ThemeProvider } from "@/lib/theme"
import { ToastProvider } from "@/lib/toast"

const container = document.getElementById("root")
if (!container) throw new Error("Elemen #root tidak ditemukan")

createRoot(container).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
)
