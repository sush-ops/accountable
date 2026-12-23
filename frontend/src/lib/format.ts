export function money(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}k`
  }
  return `$${value.toFixed(0)}`
}

export function moneyFull(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function axisLabel(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}k`
  }
  return `$${value}`
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return '—'
  const [y, m, day] = d.split('-')
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return `${months[parseInt(m) - 1]} ${parseInt(day)}, ${y}`
}

export function formatMonth(ym: string): string {
  const [y, m] = ym.split('-')
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return `${months[parseInt(m) - 1]} ${y}`
}

export function formatShortMonth(ym: string): string {
  const [, m] = ym.split('-')
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return months[parseInt(m) - 1]
}

export function formatTime(dt: string): string {
  const d = new Date(dt)
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function formatDateTime(dt: string): string {
  const d = new Date(dt)
  return `${formatDate(d.toISOString().split('T')[0])} ${formatTime(dt)}`
}

export function percent(p: number): string {
  return `${p}%`
}

export function deals(n: number): string {
  return `${n} ${n === 1 ? 'deal' : 'deals'}`
}

export function contacts(n: number): string {
  return `${n} ${n === 1 ? 'contact' : 'contacts'}`
}

export function website(url: string | null | undefined): string {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

export function expectedRevenue(value: number, probability: number): number {
  return Math.floor((value * probability + 50) / 100)
}
