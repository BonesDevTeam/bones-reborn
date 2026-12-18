import { useEffect, useRef, useState } from 'react'
import type { GameState } from '../../store/gameSlice/types'
import type { GameResult } from '../../model/Field/gameResult'
import { CHEST_LIMIT, stationsLost } from '../../model/Field/gameResult'
import type { ItemData } from '../../model/Items/Item/types'
import './GameStatistics.css'
import getCombatStats from './getCombatStats'
import { ratTeeth } from '../../model/Characters/Rat/ratTeeth'

const groups = ['Усі', 'Гравці', 'Ворожа команда'] as const

interface Props {
  result: GameResult
  onMenu: () => void
  game: GameState
  items: ReadonlyMap<string, ItemData>
  onClose: () => void
}

export default function GameStatistics({ game, items, result, onMenu, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirmExit, setConfirmExit] = useState(false)
  const [group, setGroup] = useState<typeof groups[number]>('Усі')

  useEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    return () => panel.close()
  }, [])

  const inGroup = (bot: boolean) => group === 'Усі' || (group === 'Ворожа команда') === bot
  const combat = getCombatStats(game).filter((row) => inGroup(row.bot))
  const accidents = (game.fatalities ?? []).filter(({ accident, victimIndex }) =>
    accident && inGroup(game.players[victimIndex].controller === 'ai'),
  ).length
  const rows = Object.entries(game.itemsUsed ?? {}).map(([name, counts]) => {
    const count = game.players.reduce((total, player, index) => {
      if (!inGroup(player.controller === 'ai')) return total
      return total + (counts[index] ?? 0)
    }, 0)
    const item = items.get(name) ?? (name === ratTeeth.name ? ratTeeth : undefined)
    return { name, label: item?.displayName ?? name, image: item?.image, count }
  }).filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'uk'))

  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const holes = game.statics.filter(({ data }) => data.type === 'waterHole').length
  const ships = game.cataclysms.filter(event => event.kind === 'ship').length
  const best = rows[0]
  const confirming = confirmExit && !result
  const dismiss = () => confirming ? setConfirmExit(false) : onClose()
  return (
    <dialog
      ref={dialog}
      className="game-stats"
      aria-labelledby="game-stats-title"
      onCancel={(event) => {
        event.preventDefault()
        dismiss()
      }}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss() }}
    >
      <div className="game-stats-body">
        {result && (
          <div className={`game-stats-result ${result}`} role="status">
            <strong>{result === 'victory' ? 'Перемога!' : 'Поразка'}</strong>
            <span>{result === 'victory' ? (game.stolenChests != null
              ? 'Гнізда знищено, палубу звільнено!' : 'Ворожу команду переможено.')
              : (game.stolenChests ?? 0) >= CHEST_LIMIT ? 'Щури винесли п’ять скринь!'
              : stationsLost(game) ? 'Усі електростанції зруйновано. Корабель знеструмлено!'
              : 'У команди не залишилося життів.'}</span>
          </div>
        )}
        <header>
          <h2 id="game-stats-title">Статистика гри</h2>
          <span>Хід {game.turnNumber}</span>
          <button type="button" aria-label="Закрити статистику" onClick={dismiss}>×</button>
        </header>
        <div className="game-stats-actions">
          {confirming ? (
            <>
              <span role="alert">Припинити гру? Поточну партію буде втрачено.</span>
              <button type="button" onClick={() => setConfirmExit(false)}>Скасувати</button>
              <button type="button" className="exit-game" onClick={onMenu}>Припинити гру</button>
            </>
          ) : (
            <>
              <button type="button" className="resume-game" onClick={onClose}>
                {result ? 'Переглянути карту' : 'Продовжити гру'}
              </button>
              <button type="button" onClick={() => result ? onMenu() : setConfirmExit(true)}>
                До меню
              </button>
            </>
          )}
        </div>
        {game.stolenChests == null && (
          <div className="game-stats-summary">
            <div><strong>{holes}</strong>Відкритих пробоїн</div>
            <div><strong>{ships}</strong>Ворожих кораблів</div>
          </div>
        )}
        <div className="game-stats-groups" role="group" aria-label="Учасники">
          {groups.map((label) => (
            <button key={label} type="button" aria-pressed={group === label}
              onClick={() => setGroup(label)}>{label}</button>
          ))}
        </div>
        <table className="combat-stats">
          <thead>
            <tr><th scope="col">Учасник</th><th scope="col">Вбивства</th><th scope="col">Смерті</th></tr>
          </thead>
          <tbody>
            {combat.map((row) => (
              <tr key={row.key}>
                <th scope="row">
                  <span><img src={row.image} alt="" draggable={false} />{row.label}</span>
                </th>
                <td>{row.kills}</td>
                <td>{row.deaths}</td>
              </tr>
            ))}
            {accidents > 0 && (
              <tr>
                <th scope="row">Нещасний випадок</th>
                <td>{accidents}</td>
                <td>—</td>
              </tr>
            )}
          </tbody>
        </table>
        <h3>Використані предмети</h3>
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
