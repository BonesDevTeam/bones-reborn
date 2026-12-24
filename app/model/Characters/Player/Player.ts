import { createItemFromJSON } from '../../Items/Item/createItem'
import type Item from '../../Items/Item/Item'
import type { ItemData } from '../../Items/Item/types'
import type {
  BodyPart,
  BodyPartHp,
  EquippedArmorData,
  PlayerApiData,
  PlayerData,
} from './types'

export const MAX_BODY_PART_HP: BodyPartHp = {
  head: 1,
  body: 3,
  arms: 2,
  legs: 2,
}

const STARTING_LIVES = 3
export const MAX_INVENTORY_SLOTS = 5

export default class Player {
  name: string
  displayName: string
  description?: string
  image: string
  maxMovePoints: number
  currentMovePoints: number
  inventory: ItemData[]
  bodyPartHp: BodyPartHp
  armor: EquippedArmorData[]
  lives: number
  unlimitedLives?: boolean

  constructor({
    name,
    displayName,
    description,
    image,
    maxMovePoints,
    currentMovePoints,
    inventory,
    bodyPartHp = MAX_BODY_PART_HP,
    armor = [],
    unlimitedLives,
    lives = STARTING_LIVES,
  }: PlayerData) {
    this.name = name
    this.displayName = displayName
    this.description = description
    this.image = image
    this.maxMovePoints = maxMovePoints
    this.currentMovePoints = Math.min(
      currentMovePoints ?? maxMovePoints,
      maxMovePoints,
    )
    this.inventory = inventory
    this.bodyPartHp = { ...bodyPartHp }
    this.armor = armor.map((item) => ({
      ...item,
      bodyParts: [...item.bodyParts],
    }))
    this.lives = lives
    this.unlimitedLives = unlimitedLives
  }

  static fromApi(
    data: PlayerApiData,
    startingItems: ItemData[],
    lives = STARTING_LIVES,
  ): Player {
    return new Player({
      name: data.name,
      displayName: data.displayName,
      description: data.description,
      image: data.image,
      maxMovePoints: data.stats.movePoints,
      inventory: startingItems.map((data) => createItemFromJSON(data).toJSON()),
      bodyPartHp: { ...MAX_BODY_PART_HP },
      lives,
    })
  }

  static fromJSON(data: PlayerData): Player {
    return new Player(data)
  }

  get items(): Item[] {
    return this.inventory.map(createItemFromJSON)
  }

  get movementWoundPenalty(): number {
    return Math.max(0, MAX_BODY_PART_HP.legs - this.bodyPartHp.legs)
  }

  get itemUseWoundPenalty(): number {
    return Math.max(0, MAX_BODY_PART_HP.arms - this.bodyPartHp.arms)
  }

  get woundedBodyParts(): BodyPart[] {
    return (Object.keys(MAX_BODY_PART_HP) as BodyPart[]).filter(
      (part) => this.bodyPartHp[part] < MAX_BODY_PART_HP[part],
    )
  }

  healBodyPart(bodyPart: BodyPart, amount: number): boolean {
    const currentHp = this.bodyPartHp[bodyPart]
    const maxHp = MAX_BODY_PART_HP[bodyPart]
    if (currentHp >= maxHp || amount <= 0) return false

    this.bodyPartHp[bodyPart] = Math.min(maxHp, currentHp + amount)
    return true
  }

  refillItems(): void {
    this.inventory = this.items.map((item) => {
      item.refillCharges()
      return item.toJSON()
    })
  }

  canMove(cost = 1): boolean {
    return this.currentMovePoints >= cost
  }

  spendMovePoints(amount: number): void {
    this.currentMovePoints = Math.max(0, this.currentMovePoints - amount)
  }

  resetMovePoints(): void {
    this.currentMovePoints = this.maxMovePoints
  }

  restoreMovePoints(amount: number): void {
    this.currentMovePoints = Math.min(
      this.maxMovePoints,
      this.currentMovePoints + amount,
    )
  }

  takeDamage(bodyPart: BodyPart, amount: number): boolean {
    const targetPart =
      (bodyPart === 'arms' || bodyPart === 'legs') &&
      this.bodyPartHp[bodyPart] <= 0
        ? 'body'
        : bodyPart
    const armorIndex = this.armor.findIndex(
      (item) => item.durability > 0 && item.bodyParts.includes(targetPart),
    )
    if (armorIndex !== -1) {
      this.armor[armorIndex].durability -= 1
      if (this.armor[armorIndex].durability <= 0) {
        this.armor.splice(armorIndex, 1)
      }
      return false
    }

    this.bodyPartHp[targetPart] = Math.max(
      0,
      this.bodyPartHp[targetPart] - amount,
    )

    const isFatal =
      this.bodyPartHp.head <= 0 ||
      this.bodyPartHp.body <= 0 ||
      (this.bodyPartHp.arms <= 0 && this.bodyPartHp.legs <= 0)
    if (!isFatal) return false

    if (!this.unlimitedLives) this.lives = Math.max(0, this.lives - 1)
    if (this.lives > 0) this.bodyPartHp = { ...MAX_BODY_PART_HP }
    return true
  }

  toJSON(): PlayerData {
    return {
      name: this.name,
      displayName: this.displayName,
      description: this.description,
      image: this.image,
      maxMovePoints: this.maxMovePoints,
      currentMovePoints: this.currentMovePoints,
      inventory: this.inventory,
      bodyPartHp: this.bodyPartHp,
      armor: this.armor.map((item) => ({
        ...item,
        bodyParts: [...item.bodyParts],
      })),
      lives: this.lives,
      ...(this.unlimitedLives ? { unlimitedLives: true } : {}),
    }
  }
}
