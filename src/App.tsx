import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ToastProvider } from './components/ui'
import { StoreProvider } from './data/store'
import { remoteEnabled, useHashRouter } from './lib/supabase'
import { AdminGate, PublicGate, RootRedirect } from './pages/Gates'
import Cycle from './pages/painel/Cycle'
import HistoryPage from './pages/painel/HistoryPage'
import Home from './pages/painel/Home'
import Members from './pages/painel/Members'
import Settings from './pages/painel/Settings'

const Router = useHashRouter ? HashRouter : BrowserRouter

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={remoteEnabled ? <RootRedirect /> : <Navigate to="/g/familia-spotify" replace />} />
      <Route path="/g/:slug" element={<PublicGate />} />
      <Route path="/painel" element={<AdminGate />}>
        <Route index element={<Home />} />
        <Route path="membros" element={<Members />} />
        <Route path="ciclo" element={<Cycle />} />
        <Route path="historico" element={<HistoryPage />} />
        <Route path="ajustes" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  const routes = (
    <ToastProvider>
      <Router>
        <AppRoutes />
      </Router>
    </ToastProvider>
  )
  // Modo prévia: um único estado local compartilhado entre página e painel.
  return remoteEnabled ? routes : <StoreProvider>{routes}</StoreProvider>
}
