import type { PlayerSlot } from '../../model/Characters/Player/types'
import type { ReactionConfig } from '../../model/Animation/types'
import type { StaticData, StaticSlot } from '../../model/Statics/StaticObject/types'
import type { Point } from '../../shared/types'
import type { CannonShot, CannonTarget } from '../../model/Statics/Cannon/Cannon'

export type { ShotTarget } from '../../model/Items/Item/types'

export type MoveBlockReason =
  | 'noPoints'
  | 'edge'
  | 'player'
  | 'static'
  | 'busy'
  | 'dead'

export interface ExplosionEvent {
  centers: Point[]
  reaction: ReactionConfig
}

export type Combatant = number | 'cannon'

export interface GameState {
  burnedChests?: StaticData[]
  treasure?: { limit: number; scores: number[]; finished?: boolean; forfeits: number[] }
  escapePlan?: { actor: number; round: number; target: Point }
  pvpSeat?: number
  slide?: Point
  survival?: { frigates: boolean }
  cannonQueue: CannonTarget[]
  cannonShot?: CannonShot
  cannonWarning?: { name: string; position: Point }[]
  waterTemplates?: Record<'water' | 'waterHole', StaticData>
  flood?: { holes: Point[]; paths: Point[][]; riders: Record<number, number>; nextIndex: number; ignited: Point[] }
  stolenChests: number | null
  players: PlayerSlot[]
  statics: StaticSlot[]
  initialStationCount: number
  currentPlayerIndex: number
  turnNumber: number
  turnsBeforeCataclysm: number
  cataclysms: { kind: 'ship' | 'reef'; round: number }[]
  pendingCores: number
  // Item name -> player slot -> uses in the current game.
  itemsUsed: Record<string, Record<number, number>>
  steps: Record<number, number>
  waterGenerated: number
  cannonStats?: { image: string; destroyed?: number; shots: Record<string, number> }
  fatalities: { victimIndex: Combatant; killerIndex: Combatant | null; accident: boolean }[]
  // Index into the current player's inventory; null when no item is selected.
  activeItemIndex: number | null
  // True while an animation plays; input is ignored.
  isBusy: boolean
  fieldSize: { columns: number; rows: number } | null
  explosionEffect: ExplosionEvent | null
  movementRestorationEffect: Point | null
  oilStepEffect: Point | null
  fireStepEffect: Point | null
}
