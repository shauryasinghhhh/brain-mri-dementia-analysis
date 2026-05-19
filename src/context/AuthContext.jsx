import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

const DEMO_USERS = [
  { id: 1, name: 'John Doe', email: 'patient@demo.com', password: 'demo123', role: 'patient', age: 68, weight: 72, gender: 'Male' },
]

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vd_user')) } catch { return null }
  })

  const login = (email, password) => {
    const found = DEMO_USERS.find(u => u.email === email && u.password === password)
    if (!found) return { success: false, error: 'Invalid email or password' }
    const { password: _, ...safe } = found
    setUser(safe)
    localStorage.setItem('vd_user', JSON.stringify(safe))
    return { success: true, user: safe }
  }

  const register = ({ name, email, password, age, weight, gender }) => {
    const exists = DEMO_USERS.find(u => u.email === email)
    if (exists) return { success: false, error: 'Email already registered' }
    const newUser = { id: Date.now(), name, email, role: 'patient', age: parseInt(age), weight: parseFloat(weight), gender }
    setUser(newUser)
    localStorage.setItem('vd_user', JSON.stringify(newUser))
    return { success: true, user: newUser }
  }

  const logout = () => {
    try {
      const u = JSON.parse(localStorage.getItem('vd_user'))
      if (u?.id) localStorage.removeItem(`vd_token_${u.id}`)
    } catch { /* ignore */ }
    setUser(null)
    localStorage.removeItem('vd_user')
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
