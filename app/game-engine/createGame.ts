import reduce, { setFieldSize, setPlayers, setStatics, setTurnsBeforeCataclysm } from '../store/gameSlice/gameSlice'
import Player from '../model/Characters/Player/Player'
import type { PvpSettings } from './types'
import type { CellObject, FieldConfig } from '../model/Field/types'
import type { StaticSlot } from '../model/Statics/StaticObject/types'
import type { Point } from '../shared/types'
import randomElement from '../lib/randomElement/randomElement'
import { createStaticFromApi } from '../model/Statics/StaticObject/createStatic'
import characters from '../api/characters/players/[name]/mockPlayers'
import items from '../api/items/[name]/mockItems'
import statics from '../api/statics/[name]/mockStatics'

export const template = (name: string) => createStaticFromApi(statics[name]).toJSON()
export const templates = Object.fromEntries(['fire','oil','mine','core','box','boards','water','waterHole']
  .map(key => [key, template(key)]))

export interface GameSetup {
  frigates?: boolean
  mode: string
  fieldId: string
  botCount: number
  turnsBeforeCataclysm: number
  playerNames: (string | null)[]
}

const BOARDING_BOT_NAME = 'sailor'

type SpawnStrategy = 'random' | 'map'

interface Spawn {
  name: string
  kind: CellObject['kind']
  position: Point
}

function getSpawnStrategy(mode: string): SpawnStrategy {
  if (mode === 'training') return 'map'
  if (mode === 'boarding' || mode === 'rats' || mode === 'survival') return 'random'
  throw new Error(`Невідомий режим гри: "${mode}".`)
}

function getBotSpawns(
  strategy: SpawnStrategy,
  field: FieldConfig,
  mapSpawns: Spawn[],
  statics: StaticSlot[],
  botCount: number,
): Spawn[] {
  if (botCount === 0) return []
  if (!Number.isInteger(botCount) || botCount < 1) {
    throw new Error('Кількість ботів має бути додатним цілим числом.')
  }

  const staticCells = new Set(
    statics.map(({ position }) => `${position.x},${position.y}`),
  )

  if (strategy === 'map') {
    const occupied = new Set([
      ...staticCells,
      ...mapSpawns
        .filter(({ kind }) => kind === 'playerSpawn')
        .map(({ position }) => `${position.x},${position.y}`),
    ])
    const bots = mapSpawns.filter(({ kind, position }) => {
      if (kind !== 'aiSpawn') return false
      const key = `${position.x},${position.y}`
      if (occupied.has(key)) return false
      occupied.add(key)
      return true
    })
    if (bots.length < botCount) {
      throw new Error('На карті недостатньо точок появи ботів.')
    }
    return bots.slice(0, botCount)
  }

  const occupied = new Set(
    [
      ...mapSpawns.map(({ position }) => `${position.x},${position.y}`),
      ...staticCells,
    ],
  )
  const freeCells: Point[] = []
  for (let y = 0; y < field.grid.rows; y += 1) {
    for (let x = 0; x < field.grid.columns; x += 1) {
      if (!occupied.has(`${x},${y}`)) freeCells.push({ x, y })
    }
  }
  if (freeCells.length < botCount) {
    throw new Error('На карті недостатньо вільних клітинок для ботів.')
  }

  return Array.from({ length: botCount }, (): Spawn => {
    const position = randomElement(freeCells)
    if (!position) throw new Error('Не вдалося вибрати клітинку для бота.')
    freeCells.splice(freeCells.indexOf(position), 1)
    return { name: BOARDING_BOT_NAME, kind: 'aiSpawn', position }
  })
}


export function createGame(field: FieldConfig, setup: GameSetup, nicknames?: string[], rules?: PvpSettings) {
  const { mode, playerNames, botCount, turnsBeforeCataclysm } = setup
  const pvp = mode === 'pvp'
  const starts: Spawn[] = field.cells.flatMap(({ x, y, objects }) => objects.flatMap(o =>
    o.kind === 'static' ? [] : [{ name: o.name, kind: o.kind, position: { x, y } }]))
  const total = playerNames.filter(Boolean).length + botCount
  const placements = field.cells.flatMap(({ x, y, objects }) => objects.flatMap(o => o.kind !== 'static' ? [] : [{
    position: { x, y }, data: {
      ...createStaticFromApi(statics[o.name], o.chest).toJSON(),
      ...(o.fireLevel ? { fireLevel: o.fireLevel } : {}),
      ...(o.fuseRounds ? { fuseTurnsRemaining: o.fuseRounds * total } : {}),
    },
  }]))
  const treasure = rules?.variant === 'treasure'
  const placed = placements.filter(slot => slot.data.type === 'doubloonGenerator').length
  const chestCount = treasure ? Math.max(0, rules.chestCount - placed) : 0
  const fixedNests = placements.filter(slot => slot.data.type === 'ratsNest').length
  const extraNests = Math.max(0, (rules?.nestCount ?? 0) - fixedNests)
  const positions = pvp ? getBotSpawns('random', field, [], placements, total + chestCount + extraNests) : starts.filter(s => s.kind === 'playerSpawn')
  for (let i = 0; i < extraNests; i++) {
    placements.push({ position: positions.pop()!.position, data: template('ratsNest') })
  }
  for (let i = 0; i < chestCount; i++) {
    placements.push({ position: positions.pop()!.position, data: template('doubloonGenerator') })
  }
  const humans = playerNames.flatMap((name, index) => name && positions[index]
    ? [{ name, position: positions[index].position, kind: 'playerSpawn' as const }] : [])
  const bots = pvp ? positions.slice(humans.length) :
    getBotSpawns(getSpawnStrategy(mode), field, starts, placements, botCount)
  let game = reduce(undefined, setFieldSize(field.grid))
  game = reduce(game, setTurnsBeforeCataclysm(turnsBeforeCataclysm))
  game = reduce(game, setStatics({
    ratRun: mode === 'rats',
    survival: mode === 'survival' ? { frigates: setup.frigates ?? true } : undefined,
    waterTemplates: { water: templates.water, waterHole: templates.waterHole },
    statics: placements,
  }))
  if (pvp) game = { ...game, pvpSeat: -1 }
  if (treasure) game = { ...game, treasure: { limit: rules.rounds, scores: humans.map(() => 0), forfeits: [] } }
  game = reduce(game, setPlayers([...humans, ...bots].map(({ position, name, kind }, index) => {
    const ai = kind === 'aiSpawn'
    const character = characters[name]
    const equipment = character.startingInventory.map(key => items[key])
    const displayName = ai && name === 'sailor' ? "П'яний матрос"
      : nicknames?.[index] ? character.displayName + ' ' + nicknames[index] : character.displayName
    return {
      position, controller: ai ? 'ai' : 'human',
      ...(pvp ? {} : { spawnPosition: { ...position } }),
      data: {
        ...Player.fromApi({ ...character, displayName }, equipment, ai ? 1 : pvp ? rules?.lives || 3 : undefined).toJSON(),
        ...(!ai && treasure && rules.lives === 0 ? { unlimitedLives: true } : {}),
      },
    }
  })))
  return { game, setup, config: pvp ? { ...field, cells: [] } : field, items: Object.entries(items), statics: templates }
}
