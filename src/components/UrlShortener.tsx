import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Copy, Link, Check } from 'lucide-react'
import { apiService, type ShortenUrlResponse } from '@/services/api'

export function UrlShortener() {
  const [originalUrl, setOriginalUrl] = useState('')
  const [customAlias, setCustomAlias] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [shortenedUrl, setShortenedUrl] = useState<ShortenUrlResponse | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!originalUrl.trim()) {
      setError('Please enter a URL')
      return
    }

    // Basic URL validation
    try {
      new URL(originalUrl)
    } catch {
      setError('Please enter a valid URL')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      // Use the real API service
      const result = await apiService.shortenUrl({
        originalUrl,
        customAlias: customAlias || undefined
      })
      setShortenedUrl(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to shorten URL. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const copyToClipboard = async () => {
    if (!shortenedUrl) return
    try {
      await navigator.clipboard.writeText(shortenedUrl.short_url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy to clipboard:', err)
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Link className="h-6 w-6" />
            URL Shortener
          </CardTitle>
          <CardDescription>
            Create short, memorable links for your long URLs
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="originalUrl">Original URL *</Label>
              <Input
                id="originalUrl"
                type="url"
                placeholder="https://example.com/very-long-url-that-needs-shortening"
                value={originalUrl}
                onChange={(e) => setOriginalUrl(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="customAlias">Custom Alias (Optional)</Label>
              <Input
                id="customAlias"
                type="text"
                placeholder="my-custom-link"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
              />
              <p className="text-xs text-gray-500">
                Leave empty for auto-generated short URL
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded-md border border-red-200">
                {error}
              </p>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading ? 'Shortening...' : 'Shorten URL'}
            </Button>
          </form>

          {shortenedUrl && (
            <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-md">
              <h3 className="font-medium text-gray-900 mb-2">Your shortened URL:</h3>
              <div className="flex items-center gap-2">
                <Input
                  value={shortenedUrl.short_url}
                  readOnly
                  className="bg-white"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={copyToClipboard}
                  className="shrink-0"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {copied ? 'Copied to clipboard!' : 'Click to copy'}
              </p>
              <div className="mt-2 text-xs text-gray-700">
                <div><span className="font-semibold">Original URL:</span> {shortenedUrl.original_url}</div>
                {shortenedUrl.expires_at && (
                  <div><span className="font-semibold">Expires At:</span> {new Date(shortenedUrl.expires_at).toLocaleString()}</div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
} 