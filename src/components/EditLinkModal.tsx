import { useEffect, useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import type { ShortenedLink } from '@/services/api'
import { getExpiryStatus, normalizeUrlInput } from '@/lib/copy'

interface EditLinkModalProps {
  link: ShortenedLink
  onClose: () => void
  onSave: (
    id: number,
    data: { originalUrl?: string; customAlias?: string; expiresInDays?: number | null }
  ) => Promise<void>
}

const CUSTOM_ALIAS_RE = /^[a-zA-Z0-9_-]{3,40}$/

export function EditLinkModal({ link, onClose, onSave }: EditLinkModalProps) {
  const [originalUrl, setOriginalUrl] = useState(link.original_url)
  const [customAlias, setCustomAlias] = useState(link.short_code)
  const [expiryChoice, setExpiryChoice] = useState<string>('keep')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const { normalized, valid } = normalizeUrlInput(originalUrl)
    if (!valid) {
      setError('Enter a valid URL (for example, https://example.com/article).')
      return
    }

    const trimmedAlias = customAlias.trim()
    if (!trimmedAlias || !CUSTOM_ALIAS_RE.test(trimmedAlias)) {
      setError('Alias must be 3–40 characters using letters, numbers, hyphens, or underscores.')
      return
    }

    const payload: { originalUrl?: string; customAlias?: string; expiresInDays?: number | null } = {}
    if (normalized !== link.original_url) {
      payload.originalUrl = normalized
    }
    if (trimmedAlias !== link.short_code) {
      payload.customAlias = trimmedAlias
    }
    if (expiryChoice === 'never') {
      payload.expiresInDays = null
    } else if (expiryChoice !== 'keep') {
      payload.expiresInDays = Number(expiryChoice)
    }

    if (
      payload.originalUrl === undefined &&
      payload.customAlias === undefined &&
      payload.expiresInDays === undefined
    ) {
      onClose()
      return
    }

    setIsSaving(true)
    try {
      await onSave(link.id, payload)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update link.')
    } finally {
      setIsSaving(false)
    }
  }

  const originHost = typeof window !== 'undefined' ? window.location.host : 'ushort.link'
  const currentExpiry = getExpiryStatus(link.expires_at).label

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Card className="w-full max-w-md p-6 space-y-5 animate-fade-in-up shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="edit-modal-title" className="text-base font-semibold text-ink">
              Edit link
            </h2>
            <p className="text-xs font-mono text-ink-secondary truncate mt-0.5">
              /{link.short_code}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="h-8 w-8 -mr-1 -mt-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="editOriginalUrl">Destination URL</Label>
            <Input
              id="editOriginalUrl"
              type="text"
              inputMode="url"
              value={originalUrl}
              onChange={(e) => {
                setOriginalUrl(e.target.value)
                if (error) setError('')
              }}
              spellCheck={false}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="editCustomAlias">Short alias</Label>
            <div className="flex rounded-lg border border-border bg-surface overflow-hidden focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25 transition-colors">
              <span className="hidden sm:inline-flex items-center px-3 text-xs font-mono text-ink-muted bg-surface-muted border-r border-border whitespace-nowrap">
                {originHost}/
              </span>
              <input
                id="editCustomAlias"
                type="text"
                value={customAlias}
                onChange={(e) => {
                  setCustomAlias(e.target.value)
                  if (error) setError('')
                }}
                className="flex-1 min-w-0 h-9.5 px-3 bg-transparent text-sm font-mono text-ink"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <p className="text-[11px] text-ink-muted">
              Changing the alias will stop the previous short URL from redirecting.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="editExpirySelect">Expiration</Label>
            <select
              id="editExpirySelect"
              value={expiryChoice}
              onChange={(e) => setExpiryChoice(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink transition-colors hover:border-border-strong focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 cursor-pointer"
            >
              <option value="keep">Keep current ({currentExpiry})</option>
              <option value="1">1 day from now</option>
              <option value="7">7 days from now</option>
              <option value="30">30 days from now</option>
              <option value="90">90 days from now</option>
              <option value="365">1 year from now</option>
              <option value="never">Never expire</option>
            </select>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-danger bg-danger-soft px-3 py-2.5 rounded-lg border border-danger/20"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSaving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
