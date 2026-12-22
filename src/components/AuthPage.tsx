import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'
import { BrandMark } from './BrandMark'
import { ThemeToggle } from './ThemeToggle'

interface AuthPageProps {
  initialMode?: 'login' | 'signup'
}

export function AuthPage({ initialMode = 'login' }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const { user, login, register } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true })
    }
  }, [user, navigate])

  const handleToggleMode = () => {
    setIsLogin((prev) => !prev)
    setError('')
    setNotice('')
    setPassword('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your email address.')
      return
    }
    if (!isLogin && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setIsSubmitting(true)
    try {
      if (isLogin) {
        await login(trimmedEmail, password)
        navigate('/', { replace: true })
      } else {
        const result = await register(trimmedEmail, password, name.trim())
        if (result.autoLoggedIn) {
          navigate('/', { replace: true })
        } else {
          setIsLogin(true)
          setPassword('')
          setNotice(result.notice || 'Account created. Please sign in to continue.')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="w-full px-4 sm:px-6 h-16 flex items-center justify-between max-w-5xl mx-auto">
        <BrandMark />
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 pb-16 pt-4">
        <div className="w-full max-w-[400px] animate-fade-in-up">
          <Card className="shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.3)]">
            <CardHeader className="pb-5 pt-7 px-7">
              <CardTitle as="h1" className="text-[22px] font-semibold tracking-tight">
                {isLogin ? 'Sign in to UShort' : 'Create your account'}
              </CardTitle>
              <CardDescription className="text-sm">
                {isLogin
                  ? 'Manage your short links and track clicks.'
                  : 'Start shortening and organizing links in seconds.'}
              </CardDescription>
            </CardHeader>

            <CardContent className="px-7 pb-7">
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {!isLogin && (
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input
                      id="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Alex Rivera"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      placeholder={isLogin ? 'Enter your password' : 'At least 8 characters'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-muted hover:text-ink transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {notice && (
                  <p
                    role="status"
                    className="text-xs font-medium text-success bg-success-soft px-3 py-2.5 rounded-lg border border-success/20"
                  >
                    {notice}
                  </p>
                )}

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-danger bg-danger-soft px-3 py-2.5 rounded-lg border border-danger/20"
                  >
                    {error}
                  </p>
                )}

                <Button type="submit" className="w-full h-10 mt-1" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting
                    ? isLogin
                      ? 'Signing in…'
                      : 'Creating account…'
                    : isLogin
                      ? 'Sign in'
                      : 'Create account'}
                </Button>
              </form>

              <div className="mt-6 pt-5 border-t border-border text-center">
                <p className="text-xs text-ink-secondary">
                  {isLogin ? 'New to UShort?' : 'Already have an account?'}{' '}
                  <button
                    type="button"
                    onClick={handleToggleMode}
                    className="text-accent font-medium hover:underline cursor-pointer"
                  >
                    {isLogin ? 'Create an account' : 'Sign in'}
                  </button>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}