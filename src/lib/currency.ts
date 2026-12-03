// One AED display format across screens: "100 د.إ" in Arabic, "100 AED" otherwise.
export function formatAed(amount: number | string, locale: string): string {
  return locale.startsWith('ar') ? `${amount} د.إ` : `${amount} AED`
}
