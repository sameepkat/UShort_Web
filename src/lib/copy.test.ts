import { describe, expect, it } from 'vitest'
import { getExpiryStatus, getInitials, normalizeUrlInput } from './copy'

describe('normalizeUrlInput', () => {
  it('adds https:// when scheme is missing', () => {
    expect(normalizeUrlInput('example.com/path')).toEqual({
      normalized: 'https://example.com/path',
      valid: true,
    })
  })

  it('preserves valid http and https URLs', () => {
    expect(normalizeUrlInput('http://localhost:3000/test')).toEqual({
      normalized: 'http://localhost:3000/test',
      valid: true,
    })
    expect(normalizeUrlInput('https://sub.example.org/?a=1')).toEqual({
      normalized: 'https://sub.example.org/?a=1',
      valid: true,
    })
  })

  it('rejects empty or invalid URLs', () => {
    expect(normalizeUrlInput('')).toEqual({ normalized: '', valid: false })
    expect(normalizeUrlInput('   ')).toEqual({ normalized: '', valid: false })
    expect(normalizeUrlInput('ftp://example.com')).toEqual({
      normalized: 'ftp://example.com',
      valid: false,
    })
    expect(normalizeUrlInput('not a url')).toEqual({
      normalized: 'not a url',
      valid: false,
    })
  })
})

describe('getExpiryStatus', () => {
  it('returns Never when empty or zero-value date', () => {
    expect(getExpiryStatus(undefined)).toEqual({
      label: 'Never',
      tone: 'neutral',
      expired: false,
    })
    expect(getExpiryStatus('0001-01-01T00:00:00Z')).toEqual({
      label: 'Never',
      tone: 'neutral',
      expired: false,
    })
  })

  it('marks past timestamps as Expired', () => {
    const past = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    expect(getExpiryStatus(past)).toEqual({
      label: 'Expired',
      tone: 'danger',
      expired: true,
    })
  })

  it('marks near-future timestamps as warning and far-future as neutral', () => {
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
    const statusSoon = getExpiryStatus(soon)
    expect(statusSoon.tone).toBe('warning')
    expect(statusSoon.expired).toBe(false)

    const later = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    const statusLater = getExpiryStatus(later)
    expect(statusLater.tone).toBe('neutral')
    expect(statusLater.expired).toBe(false)
  })
})

describe('getInitials', () => {
  it('builds initials from name or email', () => {
    expect(getInitials('Sameep Kattel', 's@example.com')).toBe('SK')
    expect(getInitials('Alex', 'a@example.com')).toBe('A')
    expect(getInitials('', 'maya@example.com')).toBe('MA')
  })
})
