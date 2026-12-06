export default function randomElement<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T | null {
  if (items.length === 0) return null

  const value = random()
  const boundedValue = Number.isFinite(value)
    ? Math.max(0, Math.min(value, 1 - Number.EPSILON))
    : 0
  return items[Math.floor(boundedValue * items.length)]
}
