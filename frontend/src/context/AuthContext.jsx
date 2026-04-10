import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('academiQ_user')
    const token  = localStorage.getItem('academiQ_token')
    if (stored && token) {
      setUser(JSON.parse(stored))
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    const form = new URLSearchParams()
    form.append('username', email)
    form.append('password', password)
    const { data } = await api.post('/api/auth/login', form, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    })
    localStorage.setItem('academiQ_token', data.access_token)
    localStorage.setItem('academiQ_user', JSON.stringify({
      id:    data.user_id,
      name:  data.name,
      role:  data.role,
      email,
    }))
    api.defaults.headers.common['Authorization'] = `Bearer ${data.access_token}`
    setUser({ id: data.user_id, name: data.name, role: data.role, email })
    return data.role
  }

  const logout = () => {
    localStorage.removeItem('academiQ_token')
    localStorage.removeItem('academiQ_user')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
