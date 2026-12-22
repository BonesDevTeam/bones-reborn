import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import statics from '../../api/statics/[name]/mockStatics'
import { createStaticFromApi } from '../../model/Statics/StaticObject/createStatic'
import { blankMap, columns, deck, rows, tiles } from '../../model/Field/customMap'
import GameCanvas from '../GameCanvas/GameCanvas'
import SpriteLayer from '../SpriteLayer/SpriteLayer'
import type { Sprite } from '../SpriteLayer/types'
import './MapEditor.css'

const pieces = new Map(Object.entries(tiles).map(([code, tile]) => {
  // Show a full chest without rolling the match loot on the client.
  const object = createStaticFromApi(statics[tile.name], tile.chest?.mode === 'random'
    ? { mode: 'fixed', items: [tile.chest.possibleItems[0]], canInspect: true } : tile.chest)
  const fire = tile.fireLevel
  const label = fire ? ['', 'Мале полум’я', 'Середнє полум’я', 'Велике полум’я'][fire] : object.displayName
  const sprite = {
    src: fire === 3 ? object.images.big : fire === 2 ? object.images.mid : object.image,
    size: object.size, fire, powerStation: object.type === 'powerStation',
    water: object.type === 'water' ? object.images : undefined,
    ice: object.type === 'ice' ? object.images : undefined,
  }
  return [code, { label, sprite }] as const
}))

export function CustomBoard({ layout }: { layout: string }) {
  const root = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 })
  useEffect(() => {
    const container = root.current!
    const observer = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = container
      if (!w || !h) return
      // The playable grid occupies the central 60% of the ship image.
      setView({ scale: 5 / 3, x: -w / 3, y: -h / 3 })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])
  const sprites = useMemo(() => {
    const result: Sprite[] = []
    for (let i = 0; i < layout.length; i++) {
      const piece = pieces.get(layout[i])
      if (piece) result.push({ ...piece.sprite, position: { x: i % columns, y: Math.floor(i / columns) } })
    }
    return result
  }, [layout])
  return <div ref={root} className="custom-board">
    <GameCanvas config={deck} view={view} />
    <SpriteLayer config={deck} view={view} sprites={sprites} className="statics-canvas" label="Власна карта" />
  </div>
}

type Props = {
  initial: string
  required: number
  onCancel: () => void
  onApply: (layout: string) => void
}

export default function MapEditor({ initial, required, onCancel, onApply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [layout, setLayout] = useState(initial)
  const [tool, setTool] = useState('b')
  const [zoom, setZoom] = useState(false)
  const [pan, setPan] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const stroke = useRef<{ id: number; x: number; y: number; before: string } | null>(null)
  const free = layout.split('.').length - 1
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])

  function remember(previous: string) {
    setHistory(list => [...list.slice(-49), previous])
  }

  function draw(e: PointerEvent<HTMLDivElement>) {
    if (pan || !e.isPrimary) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor((e.clientX - rect.left) * columns / rect.width)
    const y = Math.floor((e.clientY - rect.top) * rows / rect.height)
    if (x < 0 || x >= columns || y < 0 || y >= rows) return
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      stroke.current = { id: e.pointerId, x, y, before: layout }
    }
    const last = stroke.current
    if (!last || last.id !== e.pointerId) return
    const dx = x - last.x, dy = y - last.y
    const count = Math.max(1, Math.abs(dx), Math.abs(dy))
    const indices = Array.from({ length: count }, (_, i) =>
      Math.round(last.y + dy * (i + 1) / count) * columns + Math.round(last.x + dx * (i + 1) / count))
    last.x = x
    last.y = y
    setLayout(current => {
      const cells = current.split('')
      for (const index of indices) cells[index] = tool
      return cells.join('')
    })
  }

  return <dialog ref={dialog} className="map-editor" aria-label="Редактор карти" onCancel={onCancel}>
    <header>
      <button onClick={onCancel}>Назад</button>
      <span className={free < required ? 'too-few' : ''}>Вільно {free} · потрібно {required}</span>
      <button className="apply" disabled={free < required} onClick={() => onApply(layout)}>Застосувати</button>
    </header>
    <div className="map-surface">
      <div className="map-paper" data-zoom={zoom} data-pan={pan}
        onPointerDown={draw} onPointerMove={draw}
        onLostPointerCapture={e => {
          if (stroke.current?.id !== e.pointerId) return
          if (stroke.current.before !== layout) remember(stroke.current.before)
          stroke.current = null
        }}>
        <CustomBoard layout={layout} />
      </div>
    </div>
    <div className="map-tools">
      <button aria-pressed={zoom} onClick={() => { setZoom(!zoom); setPan(false) }}>{zoom ? 'Уся карта' : 'Збільшити'}</button>
      <button disabled={!zoom} aria-pressed={pan} onClick={() => setPan(!pan)}>Рухати</button>
      <button aria-pressed={!pan && tool === '.'} onClick={() => { setTool('.'); setPan(false) }}>Гумка</button>
      <button disabled={!history.length} onClick={() => {
        setLayout(history[history.length - 1])
        setHistory(history.slice(0, -1))
      }}>Скасувати</button>
      <button disabled={layout === blankMap} onClick={() => { remember(layout); setLayout(blankMap) }}>Очистити</button>
    </div>
    <strong aria-live="polite">{pan ? 'Перетягуйте карту' : pieces.get(tool)?.label ?? 'Гумка'}</strong>
    <div className="map-palette" role="group" aria-label="Об’єкти">
      {Array.from(pieces, ([code, { label, sprite }]) =>
        <button key={code} title={label} aria-label={label} aria-pressed={!pan && tool === code}
          onClick={() => { setTool(code); setPan(false) }}>
          <span style={{ backgroundImage: 'url("' + sprite.src + '")',
            backgroundSize: sprite.powerStation || (sprite.fire ?? 0) > 1 ? '1000% 100%' : 'contain' }} />
        </button>)}
    </div>
  </dialog>
}
