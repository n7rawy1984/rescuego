// UAE mobile numbers only (guest start). Returns +9715XXXXXXXX or null.
// Prefixes: 50, 52, 54, 55, 56, 58 (Etisalat/e& and du).
export function normalizeUaeMobile(input: string): string | null {
  const digits = input.replace(/[\s().-]/g, '').replace(/^\+/, '')
  const local = digits.startsWith('00971')
    ? digits.slice(5)
    : digits.startsWith('971')
      ? digits.slice(3)
      : digits.startsWith('0')
        ? digits.slice(1)
        : digits
  return /^5[024568]\d{7}$/.test(local) ? `+971${local}` : null
}
