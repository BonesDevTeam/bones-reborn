import { useEffect, useRef, useState } from 'react'
import type { GameState } from '../../store/gameSlice/types'
import type { GameResult } from '../../model/Field/gameResult'
import { standings } from '../../model/Field/gameResult'
import { CHEST_LIMIT, stationsLost } from '../../model/Field/gameResult'
import type { ItemData } from '../../model/Items/Item/types'
import './GameStatistics.css'
import getCombatStats from './getCombatStats'
import { ratTeeth } from '../../model/Characters/Rat/ratTeeth'

const groups = ['Усі', 'Гравці', 'Ворожа команда'] as const

function StatIcon({ name }: { name: string }) {
  const src = name === 'amountWaterHoles'
    ? '/assets/Modes/Icons/amountWaterHoles.png'
    : `/assets/UI/Icons/Params/${name}.png`
  return <img className="stat-icon" src={src} alt="" draggable={false} />
}

interface Props {
  training?: boolean
  result: GameResult
  onMenu: () => void
  game: GameState
  items: ReadonlyMap<string, ItemData>
  onClose: () => void
}

export default function GameStatistics({ game, items, result, onMenu, onClose, training }: Props) {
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
    accident && inGroup(victimIndex === 'cannon' || game.players[victimIndex].controller === 'ai'),
  ).length
  const shots = inGroup(true) ? game.cannonStats?.shots : undefined
  const names = new Set([...Object.keys(game.itemsUsed ?? {}), ...Object.keys(shots ?? {})])
  const rows = [...names].map(name => {
    const counts = game.itemsUsed?.[name] ?? {}
    const count = game.players.reduce((total, player, index) => {
      if (!inGroup(player.controller === 'ai')) return total
      return total + (counts[index] ?? 0)
    }, shots?.[name] ?? 0)
    const item = items.get(name) ?? (name === ratTeeth.name ? ratTeeth : undefined)
    return { name, label: item?.displayName ?? name, image: item?.image, count }
  }).filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'uk'))

  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const holes = game.statics.filter(({ data }) => data.type === 'waterHole').length
  const ships = game.cataclysms.filter(event => event.kind === 'ship').length
  const best = rows[0]
  const confirming = confirmExit && !result
  const ranking = standings(game)
  const leaders = ranking.filter(row => !row.left && row.score === ranking[0].score)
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
            <span>{game.treasure ? leaders.map(row => row.name).join(', ') + ' · ' + (leaders[0]?.score ?? 0) + ' дубл.'
              : result === 'victory' && game.pvpSeat !== undefined ? 'Ви перемогли всіх суперників!'
              : result === 'victory' && game.survival
              ? 'Усі пробоїни залатано! Корабель на плаву, тримаємо курс на гавань!'
              : result === 'victory' ? (game.stolenChests != null
              ? 'Гнізда знищено, палубу звільнено!' : 'Ворожу команду переможено.')
              : (game.stolenChests ?? 0) >= CHEST_LIMIT ? 'Щури винесли п’ять скринь!'
              : stationsLost(game) ? 'Усі електростанції зруйновано. Корабель знеструмлено!'
              : game.pvpSeat !== undefined ? 'Ви вибули з бою.' : 'У команди не залишилося життів.'}</span>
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
              <span role="alert">{game.pvpSeat !== undefined ? 'Залишити бій? Ви втратите своє місце.'
                : training ? 'Завершити навчання? Тренувальний бій не зберігається.'
                : 'Вийти в меню? Продовжити можна з початку останнього ходу гравця. Дії після збереження буде втрачено.'}</span>
              <button type="button" onClick={() => setConfirmExit(false)}>Скасувати</button>
              <button type="button" className="exit-game" onClick={onMenu}>Вийти в меню</button>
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
        {game.treasure && <section className="treasure-ranking">
          <strong><img src="/assets/UI/Icons/Units/doubloon.png" alt="" />Скриня мерця · Дублони</strong>
          {ranking.map(row => (
            <div key={row.seat} className={!row.left && row.score === ranking[0].score ? 'leader' : ''}>
              <span>{row.name}{row.seat === game.pvpSeat && ' (ви)'}{row.left && ' · вийшов'}</span>
              <b>{row.score}</b>
            </div>
          ))}
        </section>}
        <div className="game-stats-summary">
          <div><strong><StatIcon name="footprint" />{game.players.reduce((sum, slot, index) =>
            slot.controller === 'ai' ? sum : sum + (game.steps?.[index] ?? 0), 0)}</strong>Клітинок пройшли гравці</div>
          <div><strong><StatIcon name="waterDrop" />{game.waterGenerated ?? 0}</strong>Клітинок води утворилося</div>
          {game.stolenChests == null && <>
            <div><strong><StatIcon name="amountWaterHoles" />{holes}</strong>Відкритих пробоїн</div>
            <div><strong><StatIcon name="bullet" />{ships}</strong>Ворожих кораблів</div>
          </>}
        </div>
        <div className="game-stats-groups" role="group" aria-label="Учасники">
          {groups.map((label) => (
            <button key={label} type="button" aria-pressed={group === label}
              onClick={() => setGroup(label)}>{label}</button>
          ))}
        </div>
        <table className="combat-stats">
          <thead>
            <tr>
              <th scope="col">Учасник</th>
              <th scope="col"><StatIcon name="goal" />Вбивства</th>
              <th scope="col"><StatIcon name="skull" />Смерті</th>
              <th scope="col"><StatIcon name="footprint" />Кроки</th>
            </tr>
          </thead>
          <tbody>
            {combat.map((row) => (
              <tr key={row.key}>
                <th scope="row">
                  <span><img src={row.image} alt="" draggable={false} />{row.label}</span>
                </th>
                <td>{row.kills}</td>
                <td>{row.deaths}</td>
                <td>{row.steps ?? '—'}</td>
              </tr>
            ))}
            {accidents > 0 && (
              <tr>
                <th scope="row">Нещасний випадок</th>
                <td>{accidents}</td>
                <td>—</td>
                <td>—</td>
              </tr>
            )}
          </tbody>
        </table>
        <h3>Використані предмети</h3>
        <div className="game-stats-summary" aria-live="polite">
          <div><strong><StatIcon name="hand" />{total}</strong>Використань</div>
          <div><strong><StatIcon name="bag" />{rows.length}</strong>Видів предметів</div>
          {best && (
            <div className="game-stats-best">
              {best.image && <img src={best.image} alt="" />}
              <span><StatIcon name="award" />Найчастіше<strong>{best.label} ×{best.count}</strong></span>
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
