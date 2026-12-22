export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

export function normalizeUrlInput(raw: string): { normalized: string; valid: boolean } {
  const trimmed = raw.trim()
  if (!trimmed) return { normalized: '', valid: false }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const parsed = new URL(withScheme)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { normalized: trimmed, valid: false }
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      // Allow localhost for local testing
      if (parsed.hostname !== 'localhost') {
        return { normalized: trimmed, valid: false }
      }
    }
    return { normalized: parsed.toString(), valid: true }
  } catch {
    return { normalized: trimmed, valid: false }
  }
}

export interface ExpiryStatus {
  label: string
  tone: 'neutral' | 'warning' | 'danger'
  expired: boolean
}

export function getExpiryStatus(expiresAt?: string): ExpiryStatus {
  if (!expiresAt) {
    return { label: 'Never', tone: 'neutral', expired: false }
  }
  const date = new Date(expiresAt)
  if (Number.isNaN(date.getTime()) || date.getFullYear() <= 1) {
    return { label: 'Never', tone: 'neutral', expired: false }
  }

  const diffMs = date.getTime() - Date.now()
  if (diffMs <= 0) {
    return { label: 'Expired', tone: 'danger', expired: true }
  }

  const diffHours = diffMs / (1000 * 60 * 60)
  if (diffHours < 24) {
    const hours = Math.max(1, Math.ceil(diffHours))
    return { label: `${hours}h left`, tone: 'warning', expired: false }
  }

  const diffDays = Math.ceil(diffHours / 24)
  if (diffDays <= 7) {
    return { label: `${diffDays}d left`, tone: 'warning', expired: false }
  }
  if (diffDays < 365) {
    return { label: `${diffDays}d left`, tone: 'neutral', expired: false }
  }
  return { label: date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }), tone: 'neutral', expired: false }
}

export function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'U').trim()
  if (!source) return 'U'
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/)
    return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function formatShortDate(iso?: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
