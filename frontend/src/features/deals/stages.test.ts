import { describe, it, expect } from 'vitest'
import { defaultProbability, isLate, expectedRevenue, totalExpectedRevenue } from './stages'

describe('defaultProbability', () => {
  it('returns correct probabilities', () => {
    expect(defaultProbability('new')).toBe(10)
    expect(defaultProbability('qualified')).toBe(25)
    expect(defaultProbability('proposal')).toBe(50)
    expect(defaultProbability('negotiation')).toBe(75)
    expect(defaultProbability('won')).toBe(100)
    expect(defaultProbability('lost')).toBe(0)
  })
})

describe('isLate', () => {
  it('returns true for open deal with past close date', () => {
    expect(isLate('new', '2026-01-01', '2026-06-15')).toBe(true)
  })
  it('returns false for won/lost', () => {
    expect(isLate('won', '2026-01-01', '2026-06-15')).toBe(false)
    expect(isLate('lost', '2026-01-01', '2026-06-15')).toBe(false)
  })
  it('returns false for no close date', () => {
    expect(isLate('new', null, '2026-06-15')).toBe(false)
  })
  it('returns false if close date is today', () => {
    expect(isLate('new', '2026-06-15', '2026-06-15')).toBe(false)
  })
})

describe('expectedRevenue', () => {
  it('half-up rounding matches backend', () => {
    expect(expectedRevenue(1000, 50)).toBe(500)
    expect(expectedRevenue(1000, 33)).toBe(330)
    expect(expectedRevenue(100, 1)).toBe(1)
  })
})

describe('totalExpectedRevenue', () => {
  it('sums raw products before rounding', () => {
    const result = totalExpectedRevenue([
      { value: 1000, probability: 50 },
      { value: 1000, probability: 50 },
    ])
    expect(result).toBe(1000)
  })

  it('returns 0 for an empty list', () => {
    expect(totalExpectedRevenue([])).toBe(0)
  })

  it('rounds the total once, not each deal individually', () => {
    // 3 deals × $1 × 50%: individually each rounds to 1, sum = 3
    // but raw sum = 150, (150+50)//100 = 2  ← correct half-up on the total
    const result = totalExpectedRevenue([
      { value: 1, probability: 50 },
      { value: 1, probability: 50 },
      { value: 1, probability: 50 },
    ])
    expect(result).toBe(2)
  })
})

describe('expectedRevenue edge cases', () => {
  it('half-up: .5 rounds up', () => {
    // value=1, prob=50 → raw=50, (50+50)/100=1.0 → floor=1
    expect(expectedRevenue(1, 50)).toBe(1)
  })

  it('handles zero probability', () => {
    expect(expectedRevenue(100000, 0)).toBe(0)
  })

  it('handles 100% probability', () => {
    expect(expectedRevenue(5000, 100)).toBe(5000)
  })
})
