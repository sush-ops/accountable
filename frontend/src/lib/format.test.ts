import { describe, it, expect } from 'vitest'
import { money, axisLabel, formatDate, percent, deals, website, expectedRevenue } from './format'

describe('money', () => {
  it('formats thousands with k', () => {
    expect(money(150_000)).toBe('$150k')
    expect(money(1_500)).toBe('$2k')
  })
  it('formats millions with M', () => {
    expect(money(1_200_000)).toBe('$1.2M')
    expect(money(2_000_000)).toBe('$2M')
  })
  it('formats small values', () => {
    expect(money(500)).toBe('$500')
  })
})

describe('axisLabel', () => {
  it('formats 150k', () => {
    expect(axisLabel(150_000)).toBe('$150k')
  })
  it('formats 1.2M', () => {
    expect(axisLabel(1_200_000)).toBe('$1.2M')
  })
})

describe('formatDate', () => {
  it('formats date string', () => {
    expect(formatDate('2026-06-15')).toBe('Jun 15, 2026')
  })
  it('returns em dash for null', () => {
    expect(formatDate(null)).toBe('—')
  })
})

describe('percent', () => {
  it('appends %', () => {
    expect(percent(75)).toBe('75%')
  })
})

describe('deals', () => {
  it('singular', () => {
    expect(deals(1)).toBe('1 deal')
  })
  it('plural', () => {
    expect(deals(2)).toBe('2 deals')
  })
})

describe('website', () => {
  it('adds https:// if missing', () => {
    expect(website('example.com')).toBe('https://example.com')
  })
  it('preserves existing https://', () => {
    expect(website('https://example.com')).toBe('https://example.com')
  })
  it('returns empty string for null', () => {
    expect(website(null)).toBe('')
  })
})

describe('expectedRevenue', () => {
  it('half-up rounding', () => {
    expect(expectedRevenue(1000, 50)).toBe(500)
    expect(expectedRevenue(1000, 33)).toBe(330)
  })
})
