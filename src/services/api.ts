export interface ShortenUrlRequest {
  url: string
  expires_at?: string
  custom_code?: string
}

export interface ShortenUrlResponse {
  short_url: string
  original_url: string
  expires_at?: string
}

export interface ApiError {
  message: string
  code?: string
}

export interface AuthRequest {
  email: string
  password: string
  name?: string
}

export interface AuthResponse {
  user: {
    id: string
    email: string
    name?: string
  }
  token: string
}

export interface ApiUser {
  name: string;
  email: string;
  role: string;
}

export interface ContinueSessionResponse {
  success: boolean;
  user: ApiUser;
}

class ApiService {
  private baseUrl: string

  constructor(baseUrl: string = import.meta.env.VITE_API_BASE_URL) {
    this.baseUrl = baseUrl
  }

  private getAuthHeaders(): HeadersInit {
    return {
      'Content-Type': 'application/json',
    }
  }

  async shortenUrl(data: { originalUrl: string; customAlias?: string }): Promise<ShortenUrlResponse> {
    try {
      // Compute expires_at as 1 month from now
      const now = new Date()
      const expiresAt = new Date(now.setMonth(now.getMonth() + 1)).toISOString()
      const payload: ShortenUrlRequest = {
        url: data.originalUrl,
        expires_at: expiresAt,
      }
      if (data.customAlias) {
        payload.custom_code = data.customAlias
      }
      const response = await fetch(`${this.baseUrl}/shorten`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(payload),
        credentials: 'include',
      })

      if (!response.ok) {
        const errorData: ApiError = await response.json()
        throw new Error(errorData.message || 'Failed to shorten URL')
      }

      const result: ShortenUrlResponse = await response.json()
      const backendUrl = new URL(result.short_url)
      result.short_url = `${window.location.origin}${backendUrl.pathname}`

      return result
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Network error occurred')
    }
  }

  async login(data: { email: string; password: string }): Promise<AuthResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        credentials: 'include',
      })

      if (!response.ok) {
        const errorData: ApiError = await response.json()
        throw new Error(errorData.message || 'Login failed')
      }

      return await response.json()
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Network error occurred')
    }
  }

  async register(data: { email: string; password: string; name?: string }): Promise<AuthResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        credentials: 'include',
      })

      if (!response.ok) {
        const errorData: ApiError = await response.json()
        throw new Error(errorData.message || 'Registration failed')
      }

      return await response.json()
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Network error occurred')
    }
  }

  async continueSession(): Promise<ApiUser> {
    const response = await fetch(`${this.baseUrl}/continue`, {
      method: 'GET',
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error('Not authenticated')
    }
    const data: ContinueSessionResponse = await response.json();
    return data.user;
  }

  async getOriginalUrl(shortCode: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/${shortCode}`, {
      method: 'GET',
      credentials: 'include',
    })
    
    if (!response.ok) {
      throw new Error('URL not found or has expired')
    }
    
    const data = await response.json()
    return data.original_url || data.url
  }
}

export const apiService = new ApiService() 
