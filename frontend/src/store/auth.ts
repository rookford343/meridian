import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import { tokenStorage } from '../api/client.js'

interface AuthState {
  isLoggedIn: boolean
  login(token: string): void
  logout(): void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(() => tokenStorage.get() !== null)

  const login = useCallback((token: string) => {
    tokenStorage.set(token)
    setIsLoggedIn(true)
  }, [])

  const logout = useCallback(() => {
    tokenStorage.clear()
    setIsLoggedIn(false)
  }, [])

  return (
    <AuthContext.Provider value={{ isLoggedIn, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
