import { useMemo, useState } from 'react'
import {
  BarChart2,
  Check,
  Copy,
  ExternalLink,
  Link2Off,
  Loader2,
  MousePointerClick,
  Pencil,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { EditLinkModal } from './EditLinkModal'
import { LinkAnalyticsModal } from './LinkAnalyticsModal'
import { QrCodeModal } from './QrCodeModal'
import { useToast } from '@/contexts/ToastContext'
import type { ShortenedLink } from '@/services/api'
import { copyToClipboard, formatShortDate, getExpiryStatus } from '@/lib/copy'
import { cn } from '@/lib/utils'

interface LinksListProps {
  links: ShortenedLink[]
  isLoading: boolean
  error: string
  onRetry: () => void
  onUpdate: (
    id: number,
    data: { originalUrl?: string; customAlias?: string; expiresInDays?: number | null }
  ) => Promise<void>
  onDelete: (id: number) => Promise<void>
}

type StatusFilter = 'all' | 'active' | 'expiring' | 'expired'
type SortOption = 'newest' | 'clicks' | 'expiring'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'expiring', label: 'Expiring' },
  { value: 'expired', label: 'Expired' },
]

export function LinksList({
  links,
  isLoading,
  error,
  onRetry,
  onUpdate,
  onDelete,
}: LinksListProps) {
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [editingLink, setEditingLink] = useState<ShortenedLink | null>(null)
  const [qrLink, setQrLink] = useState<ShortenedLink | null>(null)
  const [analyticsLink, setAnalyticsLink] = useState<ShortenedLink | null>(null)
  const [deleteError, setDeleteError] = useState('')

  const totalClicks = useMemo(
    () => links.reduce((sum, item) => sum + (item.click_count || 0), 0),
    [links]
  )

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matching = links.filter((link) => {
      if (q) {
        const matchesQuery =
          link.short_code.toLowerCase().includes(q) ||
          link.original_url.toLowerCase().includes(q) ||
          link.short_url.toLowerCase().includes(q)
        if (!matchesQuery) return false
      }

      if (statusFilter !== 'all') {
        const expiry = getExpiryStatus(link.expires_at)
        if (statusFilter === 'expired' && !expiry.expired) return false
        if (statusFilter === 'expiring' && expiry.tone !== 'warning') return false
        if (statusFilter === 'active' && expiry.expired) return false
      }

      return true
    })

    const sorted = [...matching]
    if (sortBy === 'clicks') {
      sorted.sort((a, b) => (b.click_count || 0) - (a.click_count || 0))
    } else if (sortBy === 'expiring') {
      sorted.sort((a, b) => {
        const aTime = a.expires_at ? new Date(a.expires_at).getTime() : Number.POSITIVE_INFINITY
        const bTime = b.expires_at ? new Date(b.expires_at).getTime() : Number.POSITIVE_INFINITY
        return aTime - bTime
      })
    } else {
      sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    }
    return sorted
  }, [links, query, statusFilter, sortBy])

  const handleCopy = async (link: ShortenedLink) => {
    const ok = await copyToClipboard(link.short_url)
    if (ok) {
      setCopiedId(link.id)
      toast({
        title: 'Copied to clipboard',
        description: link.short_url,
        tone: 'success',
      })
      setTimeout(() => {
        setCopiedId((current) => (current === link.id ? null : current))
      }, 1800)
    } else {
      toast({
        title: 'Copy failed',
        description: 'Could not access clipboard.',
        tone: 'error',
      })
    }
  }

  const handleConfirmDelete = async (id: number) => {
    setDeleteError('')
    setDeletingId(id)
    try {
      await onDelete(id)
      setConfirmDeleteId(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not delete link.'
      setDeleteError(msg)
      toast({ title: 'Delete failed', description: msg, tone: 'error' })
    } finally {
      setDeletingId(null)
    }
  }

  const hasActiveFilters = query.trim() !== '' || statusFilter !== 'all'

  return (
    <section aria-labelledby="links-heading" className="space-y-3">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h2 id="links-heading" className="text-sm font-semibold text-ink">
              Your links
            </h2>
            {!isLoading && !error && (
              <span className="text-xs text-ink-muted tabular-nums">
                {links.length} {links.length === 1 ? 'link' : 'links'} · {totalClicks.toLocaleString()}{' '}
                {totalClicks === 1 ? 'click' : 'clicks'}
              </span>
            )}
          </div>

          {links.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter links…"
                  aria-label="Filter links"
                  className="h-9 pl-8 text-xs bg-surface"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort links"
                className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-ink hover:border-border-strong focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 cursor-pointer shrink-0"
              >
                <option value="newest">Newest</option>
                <option value="clicks">Most clicked</option>
                <option value="expiring">Expiring soon</option>
              </select>
            </div>
          )}
        </div>

        {links.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter by status">
            {STATUS_OPTIONS.map((option) => {
              const active = statusFilter === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatusFilter(option.value)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-ink text-surface'
                      : 'bg-surface-muted text-ink-secondary hover:text-ink hover:bg-border/70'
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {deleteError && (
        <p
          role="alert"
          className="text-xs font-medium text-danger bg-danger-soft px-3 py-2 rounded-lg border border-danger/20"
        >
          {deleteError}
        </p>
      )}

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-border" aria-busy="true" aria-label="Loading links">
            {[0, 1, 2].map((i) => (
              <div key={i} className="px-4 sm:px-5 py-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="h-4 w-36 rounded bg-surface-muted animate-pulse" />
                  <div className="h-3 w-64 max-w-full rounded bg-surface-muted animate-pulse" />
                </div>
                <div className="h-8 w-24 rounded bg-surface-muted animate-pulse shrink-0" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="px-6 py-10 text-center space-y-3">
            <p className="text-sm font-medium text-ink">Couldn’t load your links</p>
            <p className="text-xs text-ink-secondary max-w-md mx-auto">{error}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </Button>
          </div>
        ) : links.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <div className="mx-auto h-10 w-10 rounded-full bg-surface-muted flex items-center justify-center text-ink-muted mb-3">
              <Link2Off className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-ink">No links yet</p>
            <p className="text-xs text-ink-secondary">
              Paste a URL above to create your first short link.
            </p>
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <p className="text-sm font-medium text-ink">No matching links</p>
            <p className="text-xs text-ink-secondary">
              Try a different search or status filter
              {hasActiveFilters && (
                <>
                  {' '}or{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setStatusFilter('all')
                    }}
                    className="text-accent hover:underline cursor-pointer"
                  >
                    clear filters
                  </button>
                </>
              )}
              .
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filteredLinks.map((link) => {
              const expiry = getExpiryStatus(link.expires_at)
              const isCopied = copiedId === link.id
              const isConfirming = confirmDeleteId === link.id
              const isDeleting = deletingId === link.id

              return (
                <li
                  key={link.id}
                  className="px-4 sm:px-5 py-3.5 hover:bg-surface-hover transition-colors flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4"
                >
                  {/* Primary link info */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <a
                        href={link.short_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-sm font-medium text-ink hover:text-accent transition-colors truncate max-w-full"
                      >
                        /{link.short_code}
                      </a>

                      <span
                        className={cn(
                          'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
                          expiry.tone === 'danger' && 'bg-danger-soft text-danger',
                          expiry.tone === 'warning' &&
                            'bg-amber-500/12 text-amber-700 dark:text-amber-400',
                          expiry.tone === 'neutral' && 'bg-surface-muted text-ink-muted'
                        )}
                      >
                        {expiry.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-ink-secondary min-w-0">
                      <a
                        href={link.original_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={link.original_url}
                        className="truncate hover:text-ink transition-colors"
                      >
                        {link.original_url}
                      </a>
                    </div>
                  </div>

                  {/* Meta & actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="flex items-center gap-3 text-xs text-ink-muted tabular-nums">
                      <span
                        className="inline-flex items-center justify-end gap-1 sm:w-14"
                        title="Total clicks"
                      >
                        <MousePointerClick className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{(link.click_count || 0).toLocaleString()}</span>
                      </span>
                      <span className="hidden md:inline-block md:w-[92px] text-right text-ink-muted/80 whitespace-nowrap">
                        {formatShortDate(link.created_at)}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {isConfirming ? (
                        <div className="flex items-center gap-1.5 animate-fade-in-up">
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={() => handleConfirmDelete(link.id)}
                            className="h-7.5 px-2.5 text-xs"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              'Delete'
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-7.5 px-2 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleCopy(link)}
                            aria-label={`Copy ${link.short_url}`}
                            title={isCopied ? 'Copied!' : 'Copy short URL'}
                            className="h-8 w-8"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-success" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </Button>

                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setAnalyticsLink(link)}
                            aria-label={`View analytics for /${link.short_code}`}
                            title="Analytics"
                            className="h-8 w-8"
                          >
                            <BarChart2 className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setQrLink(link)}
                            aria-label={`Show QR code for /${link.short_code}`}
                            title="QR code"
                            className="h-8 w-8"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setEditingLink(link)}
                            aria-label={`Edit /${link.short_code}`}
                            title="Edit link"
                            className="h-8 w-8"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>

                          <Button size="icon" variant="ghost" asChild className="h-8 w-8">
                            <a
                              href={link.short_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${link.short_url}`}
                              title="Open short URL"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>

                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setDeleteError('')
                              setConfirmDeleteId(link.id)
                            }}
                            aria-label={`Delete /${link.short_code}`}
                            title="Delete link"
                            className="h-8 w-8 hover:text-danger hover:bg-danger-soft"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {editingLink && (
        <EditLinkModal
          link={editingLink}
          onClose={() => setEditingLink(null)}
          onSave={onUpdate}
        />
      )}

      {analyticsLink && (
        <LinkAnalyticsModal
          link={analyticsLink}
          onClose={() => setAnalyticsLink(null)}
        />
      )}

      {qrLink && (
        <QrCodeModal
          link={qrLink}
          onClose={() => setQrLink(null)}
          onCopied={() =>
            toast({
              title: 'Copied to clipboard',
              description: qrLink.short_url,
              tone: 'success',
            })
          }
        />
      )}
    </section>
  )
}
