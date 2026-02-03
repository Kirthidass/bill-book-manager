import { format, parseISO } from 'date-fns'

export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0)
}

export function formatNumber(number) {
  return new Intl.NumberFormat('en-IN').format(number || 0)
}

export function formatDate(date, formatStr = 'dd MMM yyyy') {
  if (!date) return '-'
  try {
    const parsed = typeof date === 'string' ? parseISO(date) : date
    return format(parsed, formatStr)
  } catch {
    return '-'
  }
}

export function formatDateTime(date) {
  return formatDate(date, 'dd MMM yyyy, hh:mm a')
}

export function getInitials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ')
}

export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}
