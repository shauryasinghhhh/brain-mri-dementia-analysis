import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Detection from './pages/Detection'
import Diet from './pages/Diet'
import Progression from './pages/Progression'
import Reports from './pages/Reports'
import Training from './pages/Training'
import ScanDetails from './pages/ScanDetails'
import './App.css'

function PrivateRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard"   element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/detection"   element={<PrivateRoute><Detection /></PrivateRoute>} />
      <Route path="/diet"        element={<PrivateRoute><Diet /></PrivateRoute>} />
      <Route path="/progression" element={<PrivateRoute><Progression /></PrivateRoute>} />
      <Route path="/reports"     element={<PrivateRoute><Reports /></PrivateRoute>} />
      <Route path="/training"    element={<PrivateRoute><Training /></PrivateRoute>} />
      <Route path="/scans/:scanIndex" element={<PrivateRoute><ScanDetails /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
