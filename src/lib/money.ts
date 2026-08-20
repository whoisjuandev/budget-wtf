/**
 * Money utilities. All monetary quantities are stored as integer minor units
 * (pesos * 100). Formatting and parsing live here, in one place.
 */

/**
 * Format an integer amount of minor units as an ARS currency string, e.g. $1.234,56.
 */
export function formatMoney(minor: number): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(minor / 100)
}

/**
 * Format an integer amount of minor units with a sign prefix without the currency
 * symbol (for deltas like "$ -1.250,00"). Returns e.g. "+ $1.234,56" or "- $1.234,56".
 */
export function formatSignedMoney(minor: number): string {
  const sign = minor > 0 ? '+' : minor < 0 ? '-' : ''

  const abs = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS'
  }).format(Math.abs(minor) / 100)

  return sign ? `${sign} ${abs}` : abs
}

/**
 * Format minor units without decimals for large hero numbers (e.g. "1.234.567").
 */
export function formatMoneyWhole(minor: number, currency = true): string {
  const formatted = new Intl.NumberFormat('es-AR', {
    style: currency ? 'currency' : 'decimal',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(minor / 100)

  return formatted
}

/**
 * Convert user input (string or numeric) into integer minor units.
 * Accepts both "1234.56" and "$ 1.234,56" / "1.234,56" ARS-style input.
 */
export function toMinor(input: string | number): number {
  if (typeof input === 'number') return Math.round(input * 100)

  let s = String(input).trim()

  if (!s) return 0

  const negative = s.startsWith('-')

  s = s.replace('-', '').replace(/[^0-9.,]/g, '')

  // Detect the decimal separator.
  let decimalSep = '.'

  if (s.includes(',') && !s.includes('.')) decimalSep = ','
  else if (s.includes(',') && s.includes('.')) {
    decimalSep = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.'
  }

  if (decimalSep === ',') s = s.replace(/\./g, '').replace(',', '.')
  else s = s.replace(/,/g, '')

  const value = parseFloat(s)

  if (Number.isNaN(value)) return 0

  return (negative ? -1 : 1) * Math.round(value * 100)
}
