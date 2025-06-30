import React, { createContext, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import { apiService, type ApiUser } from '@/services/api'

interface User extends ApiUser {
  id?: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name?: string) => Promise<void>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    (async () => {
      try {
        const user = await apiService.continueSession()
        setUser(user)
      } catch {
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    })()
  }, [])

  const login = async (email: string, password: string) => {
    try {
      await apiService.login({ email, password })
      const user = await apiService.continueSession()
      setUser(user)
    } catch (error: any) {
      throw new Error(error.message || 'Login failed. Please check your credentials.')
    }
  }

  const register = async (email: string, password: string, name?: string) => {
    try {
      await apiService.register({ email, password, name })
    } catch (error: any) {
      throw new Error(error.message || 'Registration failed. Please try again.')
    }
  }

  const logout = () => {
    setUser(null)
    // Optionally, call a logout endpoint or clear cookies if needed
  }

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
} 
