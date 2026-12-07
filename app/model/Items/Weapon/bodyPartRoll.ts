import type { BodyPart } from '../../Characters/Player/types'

type BodyPartWeights = Record<BodyPart, number>

export function getBodyPartHitWeight(weights: BodyPartWeights): number {
  return Object.values(weights).reduce((sum, weight) => sum + weight, 0)
}

export function getBodyPartForRoll(
  weights: BodyPartWeights,
  roll: number,
): BodyPart | null {
  for (const [bodyPart, weight] of Object.entries(weights) as [
    BodyPart,
    number,
  ][]) {
    if (roll < weight) return bodyPart
    roll -= weight
  }

  return null
}

export function rollBodyPartByWeight(
  weights: BodyPartWeights,
  random: () => number = Math.random,
): BodyPart | null {
  return getBodyPartForRoll(
    weights,
    random() * getBodyPartHitWeight(weights),
  )
}
