import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { MainLayout } from './components/layout/MainLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { PacientesPage } from './pages/PacientesPage'
import { MedicosPage } from './pages/MedicosPage'
import { CitasPage } from './pages/CitasPage'
import { ConsultasPage } from './pages/ConsultasPage'
import { DiagnosticosPage } from './pages/DiagnosticosPage'
import { TratamientosPage } from './pages/TratamientosPage'
import { HospitalizacionPage } from './pages/HospitalizacionPage'
import { ReportesPage } from './pages/ReportesPage'

function AppRoutes() {
  const { session } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="pacientes" element={<PacientesPage />} />
          <Route path="medicos" element={<MedicosPage />} />
          <Route path="citas" element={<CitasPage />} />
          <Route path="consultas" element={<ConsultasPage />} />
          <Route path="diagnosticos" element={<DiagnosticosPage />} />
          <Route path="tratamientos" element={<TratamientosPage />} />
          <Route path="hospitalizacion" element={<HospitalizacionPage />} />
          <Route path="reportes" element={<ReportesPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          <AppRoutes />
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
