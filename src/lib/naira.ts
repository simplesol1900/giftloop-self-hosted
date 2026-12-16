// Keep stored programme values intact. This is a fixed price scale, not a live FX rate.
export const NAIRA_PER_PROGRAMME_UNIT = 1_000
const formatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function programmeToKobo(amount: number) {
  return Math.round(amount * NAIRA_PER_PROGRAMME_UNIT * 100)
}

export function formatProgrammeAmount(amount: number) {
  return formatter.format(programmeToKobo(amount) / 100)
}
