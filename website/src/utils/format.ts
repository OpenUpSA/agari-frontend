export function formatNumber(n: number) {
  return new Intl.NumberFormat().format(n)
}

export function formatBytes(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let n = bytes
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(1)} ${units[i]}`
}

export function formatDateTime(input: string | number | Date) {
  const d = input instanceof Date ? input : new Date(input)
  return d.toLocaleString()
}