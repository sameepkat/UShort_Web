import { useEffect, useState } from 'react'
import { Loader2, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { apiService, type ShortenedLink, type UrlAnalytics } from '@/services/api'
import { cn } from '@/lib/utils'

interface LinkAnalyticsModalProps {
  link: ShortenedLink
  onClose: () => void
}

function formatDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export function LinkAnalyticsModal({ link, onClose }: LinkAnalyticsModalProps) {
  const [days, setDays] = useState<7 | 30>(7)
  const [analytics, setAnalytics] = useState<UrlAnalytics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError('')
    ;(async () => {
      try {
        const data = await apiService.getUrlAnalytics(link.id, days)
        if (active) setAnalytics(data)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load analytics.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [link.id, days, reloadTick])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const daily = analytics?.daily || []
  const maxClicks = Math.max(1, ...daily.map((d) => d.clicks))
  const referrers = analytics?.referrers || []
  const totalRefClicks = Math.max(1, referrers.reduce((s, r) => s + r.clicks, 0))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analytics-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Card className="w-full max-w-lg p-6 space-y-5 animate-fade-in-up shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="analytics-modal-title" className="text-base font-semibold text-ink">
              Link analytics
            </h2>
            <p className="text-xs font-mono text-ink-secondary truncate mt-0.5">
              /{link.short_code}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5">
              {([7, 30] as const).map((windowDays) => (
                <button
                  key={windowDays}
                  type="button"
                  onClick={() => setDays(windowDays)}
                  className={cn(
                    'px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer',
                    days === windowDays
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  )}
                >
                  {windowDays}d
                </button>
              ))}
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close analytics dialog"
              className="h-8 w-8 -mr-1"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            <span>Loading click activity…</span>
          </div>
        ) : error ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-xs text-danger">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReloadTick((n) => n + 1)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-surface-muted/40 px-3.5 py-2.5">
                <p className="text-[11px] text-ink-muted">Last {days} days</p>
                <p className="text-xl font-semibold text-ink tabular-nums mt-0.5">
                  {(analytics?.window_clicks ?? 0).toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-muted/40 px-3.5 py-2.5">
                <p className="text-[11px] text-ink-muted">All-time clicks</p>
                <p className="text-xl font-semibold text-ink tabular-nums mt-0.5">
                  {(analytics?.total_clicks ?? link.click_count).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-ink-secondary">Daily clicks</p>
              <div className="rounded-lg border border-border bg-surface px-3 pt-4 pb-2">
                <div
                  className="flex items-end gap-1 h-28"
                  role="img"
                  aria-label={`Daily click bar chart over the last ${days} days`}
                >
                  {daily.map((point) => {
                    const heightPct = point.clicks === 0 ? 3 : Math.max(8, (point.clicks / maxClicks) * 100)
                    return (
                      <div
                        key={point.date}
                        title={`${formatDayLabel(point.date)}: ${point.clicks} ${point.clicks === 1 ? 'click' : 'clicks'}`}
                        className="flex-1 h-full flex items-end justify-center group"
                      >
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={cn(
                            'w-full rounded-t-sm transition-colors',
                            point.clicks === 0
                              ? 'bg-surface-muted'
                              : 'bg-accent/80 group-hover:bg-accent'
                          )}
                        />
                      </div>
                    )
                  })}
                </div>
                {daily.length > 0 && (
                  <div className="flex items-center justify-between text-[10px] text-ink-muted mt-2 tabular-nums">
                    <span>{formatDayLabel(daily[0].date)}</span>
                    <span>{formatDayLabel(daily[daily.length - 1].date)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-ink-secondary">Top referrers</p>
              {referrers.length === 0 ? (
                <p className="text-xs text-ink-muted rounded-lg border border-border px-3 py-3">
                  No click events recorded in the last {days} days yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {referrers.map((ref) => {
                    const pct = Math.round((ref.clicks / totalRefClicks) * 100)
                    return (
                      <li key={ref.referrer} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="text-ink truncate">{ref.referrer}</span>
                          <span className="text-ink-muted tabular-nums shrink-0">
                            {ref.clicks.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-surface-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-accent/80"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
