import type { CellObject, FieldCell, FieldConfig } from '../../../../model/Field/types'

const limits = {
  box: 60, boxes: 48, barrel: 32, stairs: 10, chest: 24,
  chArmor: 12, mine: 14, core: 8, oil: 32, fire: 24,
  powerStation: 4,
  boards: 8,
}

export default function randomField(id: string, seed: number, botCount: number): FieldConfig {
  // Replay the same layout for the preview and the game.
  function pick(count: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * count)
  }

  const columns = 30
  const rows = 20
  const pool = Array.from({ length: columns * rows }, (_, index) => index)
  const cells: FieldCell[] = []
  function place(object: CellObject) {
    const index = pick(pool.length)
    const cell = pool[index]
    pool[index] = pool[pool.length - 1]
    pool.pop()
    cells.push({ x: cell % columns, y: Math.floor(cell / columns), objects: [object] })
  }

  for (let i = 0; i < 4; i++) place({ kind: 'playerSpawn', name: 'sailor' })
  const types = Object.keys(limits) as (keyof typeof limits)[]
  let spare = pool.length - botCount - 2 * types.length
  for (const name of types) {
    const extra = pick(Math.min(spare, limits[name] - 2) + 1)
    spare -= extra
    for (let i = 0; i < 2 + extra; i++) {
      if (name === 'chest') {
        place({ kind: 'static', name, chest: {
          mode: 'random', itemCount: 1 + pick(4), canInspect: true,
          possibleItems: ['rocketLauncher', 'hammer', 'mineInstaller', 'core', 'medkit', 'rifle', 'chicken',
            'rumBottle', 'oilTanker', 'fireGun', 'matches', 'map', 'cleaver', 'pistol'],
        } })
      } else if (name === 'chArmor') {
        place({ kind: 'static', name, chest: {
          mode: 'fixed', canInspect: true,
          items: ['LegsArmorT1', 'BodyArmorT1', 'ArmsArmorT1', 'HeadArmorT1'],
        } })
      } else if (name === 'fire') {
        place({ kind: 'static', name, fireLevel: ([1, 2, 3] as const)[pick(3)] })
      } else if (name === 'core') {
        place({ kind: 'static', name, fuseRounds: 1 + pick(3) })
      } else {
        place({ kind: 'static', name })
      }
    }
  }
  return {
    id, grid: { columns, rows }, cells,
    background: { src: '/assets/Environments/Images/Ship.png', width: 3000, height: 2000 },
    gridOffset: { x: 600, y: 400 },
  }
}
