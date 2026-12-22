import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertCircle, ExternalLink, Loader2 } from 'lucide-react'
import { BrandMark } from './BrandMark'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { apiService } from '@/services/api'

export function UrlRedirect() {
  const { shortCode } = useParams<{ shortCode: string }>()
  const baseUrl = apiService.getBaseUrl()
  const targetUrl = baseUrl && shortCode ? `${baseUrl}/${encodeURIComponent(shortCode)}` : ''

  useEffect(() => {
    if (targetUrl) {
      window.location.href = targetUrl
    }
  }, [targetUrl])

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4">
      <div className="mb-6">
        <BrandMark />
      </div>

      <Card className="w-full max-w-sm p-6 text-center space-y-4">
        {!baseUrl ? (
          <>
            <div className="mx-auto h-10 w-10 rounded-full bg-danger-soft text-danger flex items-center justify-center">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-ink">Redirect unavailable</h1>
              <p className="text-xs text-ink-secondary">
                The API endpoint is not configured for this deployment.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/">Back to UShort</Link>
            </Button>
          </>
        ) : (
          <>
            <div className="mx-auto h-10 w-10 rounded-full bg-accent-soft text-accent flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-ink">Redirecting you…</h1>
              <p className="text-xs text-ink-secondary">
                Opening <span className="font-mono text-ink">/{shortCode}</span>
              </p>
            </div>
            {targetUrl && (
              <a
                href={targetUrl}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
              >
                Click here if you aren’t redirected
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </>
        )}
      </Card>
    </div>
  )
}