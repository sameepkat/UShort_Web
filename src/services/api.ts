export interface ShortenUrlRequest {
  url: string
  expires_at?: string
  custom_code?: string
}

export interface ShortenedLink {
  id: number
  short_code: string
  short_url: string
  original_url: string
  created_at: string
  expires_at?: string
  click_count: number
}

export interface ApiErrorPayload {
  error?: string
  message?: string
}

export interface ApiUser {
  name: string
  email: string
  role: string
}

export interface ContinueSessionResponse {
  success: boolean
  user: ApiUser
}

interface GetUrlsResponse {
  urls: ShortenedLink[]
  total?: number
  limit?: number
  offset?: number
}

export interface DailyClick {
  date: string
  clicks: number
}

export interface ReferrerStat {
  referrer: string
  clicks: number
}

export interface UrlAnalytics {
  url_id: number
  short_code: string
  days: number
  total_clicks: number
  window_clicks: number
  daily: DailyClick[]
  referrers: ReferrerStat[]
}

function normalizeBaseUrl(raw?: string): string {
  if (!raw) return ''
  return raw.trim().replace(/\/+$/, '')
}

function extractShortCode(shortUrl: string, fallbackCode?: string): string {
  if (fallbackCode) return fallbackCode
  try {
    const parsed = new URL(shortUrl)
    return parsed.pathname.replace(/^\/+/, '')
  } catch {
    return shortUrl.replace(/^\/+/, '')
  }
}

export function buildDisplayShortUrl(shortUrl: string, shortCode?: string): string {
  const code = extractShortCode(shortUrl, shortCode)
  return `${window.location.origin}/${code}`
}

async function parseApiError(response: Response, fallback: string): Promise<string> {
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      const data = (await response.json()) as ApiErrorPayload
      if (data.error && typeof data.error === 'string') return data.error
      if (data.message && typeof data.message === 'string') return data.message
    } catch {
      // fall through
    }
  } else {
    try {
      const text = (await response.text()).trim()
      if (text && text.length < 180) return text
    } catch {
      // fall through
    }
  }
  return fallback
}

class ApiService {
  private baseUrl: string

  constructor(baseUrl: string | undefined = import.meta.env.VITE_API_BASE_URL) {
    this.baseUrl = normalizeBaseUrl(baseUrl)
  }

  getBaseUrl(): string {
    return this.baseUrl
  }

  private requireBaseUrl(): string {
    if (!this.baseUrl) {
      throw new Error('API endpoint is not configured. Set VITE_API_BASE_URL and restart the app.')
    }
    return this.baseUrl
  }

  private async request(path: string, init?: RequestInit): Promise<Response> {
    const baseUrl = this.requireBaseUrl()
    try {
      return await fetch(`${baseUrl}${path}`, {
        ...init,
        credentials: 'include',
      })
    } catch (error: unknown) {
      if (error instanceof TypeError) {
        throw new Error('Unable to reach the server. Please check your connection and try again.')
      }
      throw error
    }
  }

  private mapLink(item: ShortenedLink): ShortenedLink {
    const shortCode = extractShortCode(item.short_url, item.short_code)
    return {
      ...item,
      short_code: shortCode,
      short_url: buildDisplayShortUrl(item.short_url, shortCode),
      click_count: typeof item.click_count === 'number' ? item.click_count : 0,
    }
  }

  async shortenUrl(data: {
    originalUrl: string
    customAlias?: string
    expiresInDays?: number | null
  }): Promise<ShortenedLink> {
    const payload: ShortenUrlRequest = {
      url: data.originalUrl,
    }

    if (typeof data.expiresInDays === 'number' && data.expiresInDays > 0) {
      const expiresAt = new Date(Date.now() + data.expiresInDays * 24 * 60 * 60 * 1000)
      payload.expires_at = expiresAt.toISOString()
    }

    if (data.customAlias && data.customAlias.trim()) {
      payload.custom_code = data.customAlias.trim()
    }

    const response = await this.request('/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error(await parseApiError(response, 'Failed to shorten URL'))
    }

    const result = (await response.json()) as ShortenedLink
    return this.mapLink(result)
  }

  async getUrls(params?: { q?: string; limit?: number; offset?: number }): Promise<ShortenedLink[]> {
    const search = new URLSearchParams()
    if (params?.q?.trim()) search.set('q', params.q.trim())
    if (typeof params?.limit === 'number' && params.limit > 0) search.set('limit', String(params.limit))
    if (typeof params?.offset === 'number' && params.offset > 0) search.set('offset', String(params.offset))
    const qs = search.toString()
    const response = await this.request(qs ? `/urls?${qs}` : '/urls', { method: 'GET' })

    if (!response.ok) {
      throw new Error(await parseApiError(response, 'Failed to load your links'))
    }

    const data = (await response.json()) as GetUrlsResponse | ShortenedLink[]
    const list = Array.isArray(data) ? data : data.urls || []
    return list.map((item) => this.mapLink(item))
  }

  async getUrlAnalytics(id: number, days: 7 | 30 = 7): Promise<UrlAnalytics> {
    const response = await this.request(`/urls/${id}/analytics?days=${days}`, { method: 'GET' })

    if (!response.ok) {
      throw new Error(await parseApiError(response, 'Failed to load analytics'))
    }

    return (await response.json()) as UrlAnalytics
  }

  async updateUrl(
    id: number,
    data: {
      originalUrl?: string
      customAlias?: string
      expiresInDays?: number | null
    }
  ): Promise<ShortenedLink> {
    const payload: {
      url?: string
      custom_code?: string
      expires_at?: string
      clear_expiry?: boolean
    } = {}

    if (data.originalUrl !== undefined) {
      payload.url = data.originalUrl
    }
    if (data.customAlias !== undefined && data.customAlias.trim()) {
      payload.custom_code = data.customAlias.trim()
    }
    if (data.expiresInDays === null) {
      payload.clear_expiry = true
    } else if (typeof data.expiresInDays === 'number' && data.expiresInDays > 0) {
      payload.expires_at = new Date(
        Date.now() + data.expiresInDays * 24 * 60 * 60 * 1000
      ).toISOString()
    }

    const response = await this.request(`/urls/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error(await parseApiError(response, 'Failed to update link'))
    }

    const result = (await response.json()) as ShortenedLink
    return this.mapLink(result)
  }

  async deleteUrl(id: number): Promise<void> {
    const response = await this.request(`/urls/${id}`, { method: 'DELETE' })

    if (!response.ok) {
      throw new Error(await parseApiError(response, 'Failed to delete link'))
    }
  }

  async login(data: { email: string; password: string }): Promise<void> {
    const response = await this.request('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      throw new Error(await parseApiError(response, 'Login failed. Please check your credentials.'))
    }
  }

  async register(data: { email: string; password: string; name?: string }): Promise<void> {
    const response = await this.request('/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      throw new Error(await parseApiError(response, 'Registration failed. Please try again.'))
    }
  }

  async logout(): Promise<void> {
    if (!this.baseUrl) return
    await this.request('/logout', { method: 'POST' })
  }

  async continueSession(): Promise<ApiUser> {
    const response = await this.request('/continue', { method: 'GET' })

    if (!response.ok) {
      throw new Error('Not authenticated')
    }

    const data = (await response.json()) as ContinueSessionResponse
    return data.user
  }
}

export const apiService = new ApiService()
