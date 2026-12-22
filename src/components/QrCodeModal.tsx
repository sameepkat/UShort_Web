import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Check, Copy, Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { ShortenedLink } from '@/services/api'
import { copyToClipboard } from '@/lib/copy'

interface QrCodeModalProps {
  link: ShortenedLink
  onClose: () => void
  onCopied?: () => void
}

export function QrCodeModal({ link, onClose, onCopied }: QrCodeModalProps) {
  const [svgDataUrl, setSvgDataUrl] = useState('')
  const [pngDataUrl, setPngDataUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [png, svg] = await Promise.all([
          QRCode.toDataURL(link.short_url, {
            width: 512,
            margin: 2,
            color: { dark: '#09090b', light: '#ffffff' },
          }),
          QRCode.toString(link.short_url, {
            type: 'svg',
            margin: 2,
            color: { dark: '#09090b', light: '#ffffff' },
          }),
        ])
        if (!active) return
        setPngDataUrl(png)
        setSvgDataUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
      } catch {
        if (active) setError('Could not generate QR code.')
      }
    })()
    return () => {
      active = false
    }
  }, [link.short_url])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const handleCopy = async () => {
    const ok = await copyToClipboard(link.short_url)
    if (ok) {
      setCopied(true)
      onCopied?.()
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Card className="w-full max-w-sm p-6 space-y-5 animate-fade-in-up shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="qr-modal-title" className="text-base font-semibold text-ink">
              QR Code
            </h2>
            <p className="text-xs font-mono text-ink-secondary truncate mt-0.5">
              /{link.short_code}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close QR code dialog"
            className="h-8 w-8 -mr-1 -mt-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center justify-center rounded-xl border border-border bg-white p-5">
          {error ? (
            <p className="text-xs text-danger">{error}</p>
          ) : pngDataUrl ? (
            <img
              src={pngDataUrl}
              alt={`QR code for ${link.short_url}`}
              className="w-48 h-48 object-contain"
            />
          ) : (
            <div className="w-48 h-48 rounded-lg bg-surface-muted animate-pulse" />
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted/60 px-3 py-2">
            <span className="font-mono text-xs text-ink truncate flex-1">{link.short_url}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              aria-label="Copy short URL"
              className="h-7 w-7 shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" asChild disabled={!pngDataUrl}>
              <a href={pngDataUrl} download={`ushort-${link.short_code}.png`}>
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild disabled={!svgDataUrl}>
              <a href={svgDataUrl} download={`ushort-${link.short_code}.svg`}>
                <Download className="h-3.5 w-3.5" />
                Download SVG
              </a>
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
