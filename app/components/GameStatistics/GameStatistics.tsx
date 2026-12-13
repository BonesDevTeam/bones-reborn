import { useEffect, useRef, useState } from 'react'
import type { GameState } from '../../store/gameSlice/types'
import type { ItemData } from '../../model/Items/Item/types'
import './GameStatistics.css'

const groups = ['Усі', 'Гравці', 'Боти'] as const

interface Props {
  game: GameState
  items: ReadonlyMap<string, ItemData>
  onClose: () => void
}

export default function GameStatistics({ game, items, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [group, setGroup] = useState<typeof groups[number]>('Усі')

  useEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    return () => panel.close()
  }, [])

  const rows = Object.entries(game.itemsUsed ?? {}).map(([name, counts]) => {
    const count = game.players.reduce((total, player, index) => {
      if (group !== 'Усі' && (group === 'Боти') !== (player.controller === 'ai')) return total
      return total + (counts[index] ?? 0)
    }, 0)
    const item = items.get(name)
    return { name, label: item?.displayName ?? name, image: item?.image, count }
  }).filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'uk'))

  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const best = rows[0]
  return (
    <dialog
      ref={dialog}
      className="game-stats"
      aria-labelledby="game-stats-title"
      onCancel={onClose}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="game-stats-body">
        <header>
          <h2 id="game-stats-title">Статистика гри</h2>
          <span>Хід {game.turnNumber}</span>
          <button type="button" aria-label="Закрити статистику" onClick={onClose}>×</button>
        </header>
        <div className="game-stats-groups" role="group" aria-label="Учасники">
          {groups.map((label) => (
            <button key={label} type="button" aria-pressed={group === label}
              onClick={() => setGroup(label)}>{label}</button>
          ))}
        </div>
        <div className="game-stats-summary" aria-live="polite">
          <div><strong>{total}</strong>Використань</div>
          <div><strong>{rows.length}</strong>Видів предметів</div>
          {best && (
            <div className="game-stats-best">
              {best.image && <img src={best.image} alt="" />}
              <span>Найчастіше<strong>{best.label} ×{best.count}</strong></span>
            </div>
          )}
        </div>
        <h3>Використані предмети</h3>
        {!best ? <p>Ще не використано жодного предмета.</p> : (
          <ol key={group}>
            {rows.map((row) => (
              <li key={row.name}>
                <img src={row.image} alt="" draggable={false} />
                <span>{row.label}<i style={{ width: `${100 * row.count / best.count}%` }} /></span>
                <b>×{row.count}</b>
              </li>
            ))}
          </ol>
        )}
      </div>
    </dialog>
  )
}
