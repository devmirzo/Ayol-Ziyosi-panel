import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClientProvider } from "@tanstack/react-query"
import "./index.css"
import App from "./App.tsx"
import { initFeedback } from "@/lib/feedback"
import { queryClient } from "@/lib/query"
import { initTelegram } from "@/lib/telegram"
import { initTheme } from "@/lib/theme"

initTelegram()
initTheme()
initFeedback()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
)