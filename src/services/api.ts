export interface ShortenUrlRequest {
  originalUrl: string
  customAlias?: string
}

export interface ShortenUrlResponse {
  originalUrl: string
  shortUrl: string
  alias?: string
  createdAt: string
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

  constructor(baseUrl: string = 'https://api.ushort.com') {
    this.baseUrl = baseUrl
  }

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('auth_token')
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    }
  }

  async shortenUrl(data: ShortenUrlRequest): Promise<ShortenUrlResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/shorten`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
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
      const response = await fetch(`${this.baseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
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
      const response = await fetch(`${this.baseUrl}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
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
    const shortUrl = data.customAlias 
      ? `https://ushort.com/${data.customAlias}`
      : `https://ushort.com/${shortId}`

    return {
      originalUrl: data.originalUrl,
      shortUrl,
      alias: data.customAlias,
      createdAt: new Date().toISOString(),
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
}

export const apiService = new ApiService() 