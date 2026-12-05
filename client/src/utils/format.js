/**
 * Convert paise (integer) to a formatted INR string.
 * feePaise = 50000  → "₹500.00"
 */
export function formatINR(paise) {
  if (paise == null) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(paise / 100)
}

/**
 * Format a date/timestamp to a readable string.
 */
export function formatDate(date) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatDateTime(date) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

/**
 * Convert INR rupees string to paise integer (for form inputs).
 * "500" → 50000
 */
export function rupeesToPaise(rupees) {
  return Math.round(parseFloat(rupees) * 100)
}

/**
 * Convert paise to rupees string for display in inputs.
 * 50000 → "500"
 */
export function paiseToRupees(paise) {
  if (paise == null) return ''
  return (paise / 100).toFixed(2)
}
