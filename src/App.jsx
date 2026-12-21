import AppRoutes from "./routes/AppRoutes"
import { ToastProvider } from "./components/common/Toast"
import { ServicesProvider } from "./contexts/ServicesContext"
import { AppointmentsProvider } from "./contexts/AppointmentsContext"

function App() {
  return (
    <ServicesProvider>
      <ToastProvider>
        <AppointmentsProvider>
          <AppRoutes />
        </AppointmentsProvider>
      </ToastProvider>
    </ServicesProvider>
  )
}

export default App
