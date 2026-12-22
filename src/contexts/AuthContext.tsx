import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { apiService, type ApiUser } from '@/services/api'

interface User extends ApiUser {
  id?: string
}

interface RegisterResult {
  autoLoggedIn: boolean
  notice?: string
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name?: string) => Promise<RegisterResult>
  logout: () => Promise<void>
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const sessionUser = await apiService.continueSession()
        if (active) setUser(sessionUser)
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    try {
      await apiService.login({ email, password })
      const sessionUser = await apiService.continueSession()
      setUser(sessionUser)
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, 'Login failed. Please check your credentials.'))
    }
  }, [])

  const register = useCallback(async (email: string, password: string, name?: string): Promise<RegisterResult> => {
    try {
      await apiService.register({ email, password, name })
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error, 'Registration failed. Please try again.'))
    }

    try {
      await apiService.login({ email, password })
      const sessionUser = await apiService.continueSession()
      setUser(sessionUser)
      return { autoLoggedIn: true }
    } catch {
      return {
        autoLoggedIn: false,
        notice: 'Account created! Please sign in with your new credentials.',
      }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiService.logout()
    } catch {
      // Clear local state even if network request fails
    } finally {
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
