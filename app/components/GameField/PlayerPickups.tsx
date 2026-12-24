import { useEffect, useRef, useState } from 'react'
import { useStore } from 'react-redux'
import type { RootState } from '../../store/store'
import type { FieldConfig } from '../../model/Field/types'
import type { Point, View } from '../../shared/types'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'

type Pickup = { id: number; actor: number; position: Point; image: string; name: string; delay: number }

export default function PlayerPickups({ config, view }: { config: FieldConfig; view: View }) {
  const store = useStore<RootState>()
  const layer = useRef<HTMLDivElement>(null)
  const sequence = useRef(0)
  const [icons, setIcons] = useState<Pickup[]>([])
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect))
    observer.observe(layer.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    // Observe each published frame, including multiple pickups in one React render.
    let previous = store.getState().game
    return store.subscribe(() => {
      const before = previous
      const game = store.getState().game
      previous = game
      if (before.players === game.players && before.treasure === game.treasure) return
      const pickups: Pickup[] = []
      game.players.forEach(({ controller, data, position }, actor) => {
        const prior = before.players[actor]
        if (!prior || controller === 'ai') return
        const add = (image: string, name: string) => {
          pickups.push({ id: ++sequence.current, actor, position, image, name, delay: 0 })
        }
        const inventory = prior.data.inventory
        if (inventory !== data.inventory) {
          const remaining = inventory.map(item => item.name)
          for (const item of data.inventory) {
            const index = remaining.indexOf(item.name)
            if (index < 0) add(item.image, item.displayName)
            else remaining.splice(index, 1)
          }
        }
        const previousScore = before.treasure?.scores[actor]
        const score = game.treasure?.scores[actor]
        if (previousScore !== undefined && score !== undefined) {
          for (let i = previousScore; i < score; i++) add('/assets/UI/Icons/Units/doubloon.png', 'Дублон')
        }
      })
      if (!pickups.length) return
      setIcons(current => {
        const next = [...current]
        for (const pickup of pickups) {
          const ahead = next.filter(icon => icon.actor === pickup.actor).length
          next.push({ ...pickup, delay: ahead * 160 })
        }
        return next
      })
    })
  }, [store])

  const grid = size.width && size.height ? getFieldGeometry(config, size.width, size.height) : null
  return (
    <div className="player-pickups" ref={layer}>
      {grid && icons.map(({ id, position, image, name, delay }) => {
        const cell = grid.cellSize * view.scale
        const side = Math.max(32, Math.min(64, cell * .9))
        return (
          <div key={id} className="player-pickup" style={{
            left: view.x + grid.gridX * view.scale + (position.x + .5) * cell,
            top: view.y + grid.gridY * view.scale + (position.y + .5) * cell,
            width: side, height: side,
          }}>
            <img src={image} alt={name} draggable={false}
              style={{ animationDelay: delay + 'ms' }}
              onAnimationEnd={() => setIcons(current => current.filter(icon => icon.id !== id))} />
          </div>
        )
      })}
    </div>
  )
}
