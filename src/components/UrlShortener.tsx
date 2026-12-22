import { useState } from 'react'
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { apiService, type ShortenedLink } from '@/services/api'
import { copyToClipboard, getExpiryStatus, normalizeUrlInput } from '@/lib/copy'
import { cn } from '@/lib/utils'

interface UrlShortenerProps {
  onCreated: (link: ShortenedLink) => void
}

const EXPIRY_OPTIONS: { label: string; days: number | null }[] = [
  { label: '30 days', days: 30 },
  { label: '7 days', days: 7 },
  { label: '1 day', days: 1 },
  { label: '90 days', days: 90 },
  { label: '1 year', days: 365 },
  { label: 'Never', days: null },
]

const CUSTOM_ALIAS_RE = /^[a-zA-Z0-9_-]{3,40}$/

export function UrlShortener({ onCreated }: UrlShortenerProps) {
  const [originalUrl, setOriginalUrl] = useState('')
  const [customAlias, setCustomAlias] = useState('')
  const [expiresInDays, setExpiresInDays] = useState<number | null>(30)
  const [showOptions, setShowOptions] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [latestLink, setLatestLink] = useState<ShortenedLink | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const { normalized, valid } = normalizeUrlInput(originalUrl)
    if (!valid) {
      setError('Enter a valid URL (for example, https://example.com/article).')
      return
    }

    const trimmedAlias = customAlias.trim()
    if (trimmedAlias && !CUSTOM_ALIAS_RE.test(trimmedAlias)) {
      setError('Custom alias must be 3–40 characters using letters, numbers, hyphens, or underscores.')
      return
    }

    setIsLoading(true)
    try {
      const result = await apiService.shortenUrl({
        originalUrl: normalized,
        customAlias: trimmedAlias || undefined,
        expiresInDays,
      })
      setLatestLink(result)
      setCopied(false)
      setOriginalUrl('')
      setCustomAlias('')
      onCreated(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to shorten URL. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyLatest = async () => {
    if (!latestLink) return
    const ok = await copyToClipboard(latestLink.short_url)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const originHost = typeof window !== 'undefined' ? window.location.host : 'ushort.link'

  return (
    <div className="space-y-3">
      <Card className="p-4 sm:p-5">
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Link2
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="originalUrl"
                type="text"
                inputMode="url"
                aria-label="Destination URL"
                placeholder="Paste a long URL (e.g. https://example.com/very/long/path)"
                value={originalUrl}
                onChange={(e) => {
                  setOriginalUrl(e.target.value)
                  if (error) setError('')
                }}
                className="pl-9 h-11 text-sm"
                autoComplete="off"
                spellCheck={false}
              />
            </div>

            <Button type="submit" className="h-11 px-5 shrink-0" disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLoading ? 'Shortening…' : 'Shorten'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-expanded={showOptions}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink transition-colors cursor-pointer"
            >
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-150',
                  showOptions && 'rotate-180'
                )}
              />
              {showOptions ? 'Hide link options' : 'Custom alias & expiration'}
            </button>

            {!showOptions && (
              <span className="text-xs text-ink-muted">
                Expires:{' '}
                <span className="text-ink-secondary font-medium">
                  {EXPIRY_OPTIONS.find((o) => o.days === expiresInDays)?.label}
                </span>
              </span>
            )}
          </div>

          {showOptions && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-border animate-fade-in-up">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="customAlias">Custom alias (optional)</Label>
                <div className="flex rounded-lg border border-border bg-surface overflow-hidden focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25 transition-colors">
                  <span className="hidden xs:inline-flex sm:inline-flex items-center px-3 text-xs font-mono text-ink-muted bg-surface-muted border-r border-border whitespace-nowrap">
                    {originHost}/
                  </span>
                  <input
                    id="customAlias"
                    type="text"
                    placeholder="my-launch-link"
                    value={customAlias}
                    onChange={(e) => {
                      setCustomAlias(e.target.value)
                      if (error) setError('')
                    }}
                    className="flex-1 min-w-0 h-9.5 px-3 bg-transparent text-sm font-mono text-ink placeholder:text-ink-muted"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <p className="text-[11px] text-ink-muted">
                  3–40 characters. Letters, numbers, hyphens, and underscores.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="expirySelect">Expiration</Label>
                <select
                  id="expirySelect"
                  value={expiresInDays === null ? 'never' : String(expiresInDays)}
                  onChange={(e) => {
                    const value = e.target.value
                    setExpiresInDays(value === 'never' ? null : Number(value))
                  }}
                  className="flex h-9.5 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink transition-colors hover:border-border-strong focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 cursor-pointer"
                >
                  {EXPIRY_OPTIONS.map((option) => (
                    <option
                      key={option.label}
                      value={option.days === null ? 'never' : String(option.days)}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-danger bg-danger-soft px-3 py-2.5 rounded-lg border border-danger/20"
            >
              {error}
            </p>
          )}
        </form>
      </Card>

      {latestLink && (
        <div
          role="status"
          className="rounded-xl border border-success/30 bg-success-soft/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in-up"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-success">
                Link created
              </span>
              <span className="text-[11px] text-ink-muted">
                · Expires: {getExpiryStatus(latestLink.expires_at).label}
              </span>
            </div>
            <a
              href={latestLink.short_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block font-mono text-sm font-medium text-ink hover:text-accent transition-colors truncate"
            >
              {latestLink.short_url}
            </a>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyLatest}
              className="bg-surface"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </Button>

            <Button size="icon" variant="ghost" asChild>
              <a
                href={latestLink.short_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open shortened link"
                title="Open shortened link"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>

            <Button
              size="icon"
              variant="ghost"
              onClick={() => setLatestLink(null)}
              aria-label="Dismiss notification"
              title="Dismiss"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}