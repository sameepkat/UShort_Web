import { useCallback, useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import { UrlShortener } from './UrlShortener'
import { LinksList } from './LinksList'
import { BrandMark } from './BrandMark'
import { ThemeToggle } from './ThemeToggle'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { apiService, type ShortenedLink } from '@/services/api'
import { getInitials } from '@/lib/copy'

export function Dashboard() {
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const [links, setLinks] = useState<ShortenedLink[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchLinks = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const data = await apiService.getUrls()
      setLinks(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch your links.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchLinks()
  }, [fetchLinks])

  const handleCreated = useCallback(
    (link: ShortenedLink) => {
      setLinks((prev) => [link, ...prev.filter((item) => item.id !== link.id)])
      toast({
        title: 'Link created',
        description: `/${link.short_code}`,
        tone: 'success',
      })
    },
    [toast]
  )

  const handleUpdate = useCallback(
    async (
      id: number,
      data: { originalUrl?: string; customAlias?: string; expiresInDays?: number | null }
    ) => {
      const updated = await apiService.updateUrl(id, data)
      setLinks((prev) => prev.map((item) => (item.id === id ? updated : item)))
      toast({
        title: 'Link updated',
        description: `/${updated.short_code}`,
        tone: 'success',
      })
    },
    [toast]
  )

  const handleDelete = useCallback(
    async (id: number) => {
      const target = links.find((l) => l.id === id)
      await apiService.deleteUrl(id)
      setLinks((prev) => prev.filter((item) => item.id !== id))
      toast({
        title: 'Link deleted',
        description: target ? `/${target.short_code} removed` : undefined,
      })
    },
    [links, toast]
  )

  const displayName = user?.name?.trim() || user?.email || 'Account'
  const initials = getInitials(user?.name, user?.email)

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <a href="/" className="shrink-0 focus-visible:ring-2 focus-visible:ring-accent rounded-lg">
            <BrandMark />
          </a>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <ThemeToggle />

            <div className="h-5 w-px bg-border mx-0.5 hidden sm:block" aria-hidden="true" />

            <div
              className="flex items-center gap-2 min-w-0 px-1.5"
              title={user?.email || displayName}
            >
              <span className="h-7 w-7 rounded-full bg-surface-muted border border-border text-[11px] font-semibold text-ink-secondary flex items-center justify-center shrink-0">
                {initials}
              </span>
              <span className="hidden sm:inline text-xs font-medium text-ink truncate max-w-[160px]">
                {displayName}
              </span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => void logout()}
              className="text-ink-secondary hover:text-ink px-2.5"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-ink">
              Shorten a link
            </h1>
            <p className="text-sm text-ink-secondary">
              Create clean short URLs with optional custom aliases, QR codes, and expiration dates.
            </p>
          </div>

          <UrlShortener onCreated={handleCreated} />
        </section>

        <LinksList
          links={links}
          isLoading={isLoading}
          error={error}
          onRetry={() => void fetchLinks()}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      </main>
    </div>
  )
}