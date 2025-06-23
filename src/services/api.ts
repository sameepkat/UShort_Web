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

      return await response.json()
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

  // Mock implementations for demo purposes
  async shortenUrlMock(data: ShortenUrlRequest): Promise<ShortenUrlResponse> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Simulate random failures (10% chance)
    if (Math.random() < 0.1) {
      throw new Error('Service temporarily unavailable')
    }

    const shortId = Math.random().toString(36).substring(2, 8)
    const shortUrl = data.custom_code 
      ? `https://ushort.com/${data.custom_code}`
      : `https://ushort.com/${shortId}`

    return {
      original_url: data.url,
      short_url: shortUrl,
      expires_at: data.expires_at,
    }
  }

  async loginMock(data: { email: string; password: string }): Promise<AuthResponse> {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    return {
      user: {
        id: '1',
        email: data.email,
        name: data.email.split('@')[0]
      },
      token: 'mock_jwt_token_' + Date.now()
    }
  }

  async registerMock(data: { email: string; password: string; name?: string }): Promise<AuthResponse> {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    return {
      user: {
        id: '1',
        email: data.email,
        name: data.name || data.email.split('@')[0]
      },
      token: 'mock_jwt_token_' + Date.now()
    }
  }

  async continueSession(): Promise<{ role: string }> {
    const response = await fetch(`${this.baseUrl}/continue`, {
      method: 'GET',
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error('Not authenticated')
    }
    return await response.json()
  }
}

export const apiService = new ApiService() 