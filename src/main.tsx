import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClientProvider } from "@tanstack/react-query"
import "./index.css"
import App from "./App.tsx"
import { ErrorBoundary } from "@/components/error-boundary"
import { initFeedback } from "@/lib/feedback"
import { queryClient } from "@/lib/query"
import { initTelegram } from "@/lib/telegram"
import { initTheme } from "@/lib/theme"

initTelegram()
initTheme()
initFeedback()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
)