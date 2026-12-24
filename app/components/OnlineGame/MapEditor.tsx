import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import statics from '../../api/statics/[name]/mockStatics'
import { createStaticFromApi } from '../../model/Statics/StaticObject/createStatic'
import { deckFor, grids, placedChests, placedNests, resizeMap, tiles, variants } from '../../model/Field/customMap'
import { exportMap, importMap } from '../../model/Field/mapFile'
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
  const deck = deckFor(layout)
  const { columns } = deck.grid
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
      const code = layout[i]
      const piece = pieces.get(variants[code] ? variants[code].name === 'core' ? 'k' : 'c' : code)
      if (piece) result.push({ ...piece.sprite, position: { x: i % columns, y: Math.floor(i / columns) } })
    }
    return result
  }, [layout, columns])
  return <div ref={root} className="custom-board">
    <GameCanvas config={deck} view={view} />
    <SpriteLayer config={deck} view={view} sprites={sprites} className="statics-canvas" label="Власна карта" />
  </div>
}

type Props = {
  initial: string
  participants: number
  nestCount: number
  chestCount: number
  onCancel: () => void
  onApply: (layout: string) => void
}

export default function MapEditor({ initial, participants, nestCount, chestCount, onCancel, onApply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [filesOpen, setFilesOpen] = useState(false)
  const [fileError, setFileError] = useState('')
  const [reading, setReading] = useState(false)
  const [layout, setLayout] = useState(initial)
  const { columns, rows } = deckFor(layout).grid
  const sizeIndex = grids.findIndex(grid => grid.columns === columns)
  const blankMap = '.'.repeat(layout.length)
  const [tool, setTool] = useState('b')
  const [zoom, setZoom] = useState(false)
  const [pan, setPan] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const stroke = useRef<{ id: number; x: number; y: number; before: string } | null>(null)
  const free = layout.split('.').length - 1
  const required = participants + Math.max(0, nestCount - placedNests(layout)) +
    (chestCount ? 1 + Math.max(0, chestCount - placedChests(layout)) : 0)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])

  function remember(previous: string) {
    setHistory(list => [...list.slice(-49), previous])
  }

  function changeSize(step: -1 | 1) {
    const grid = grids[sizeIndex + step]
    if (!grid) return
    const next = resizeMap(layout, grid)
    remember(layout)
    setLayout(next.layout)
    setZoom(false)
    setPan(false)
  }

  function download() {
    const blob = new Blob([exportMap(layout)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'bones-map-' + Date.now() + '.json'
    dialog.current?.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    setFileError('')
  }

  async function loadFile(file: File) {
    setReading(true)
    setFileError('')
    try {
      if (file.size > 65536) throw new Error('Файл карти завеликий. Максимум 64 КБ.')
      const next = importMap(await file.text())
      if (next !== layout) {
        remember(layout)
        setLayout(next)
      }
      setPan(false)
      setZoom(false)
      setFilesOpen(false)
    } catch (error) {
      setFileError(error instanceof SyntaxError ? 'Некоректний JSON.'
        : error instanceof Error && !(error instanceof DOMException)
          ? error.message : 'Не вдалося прочитати файл.')
    } finally {
      setReading(false)
    }
  }

  function draw(e: PointerEvent<HTMLDivElement>) {
    if (pan || reading || !e.isPrimary) return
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
      <button className="apply" disabled={reading || free < required} onClick={() => onApply(layout)}>Застосувати</button>
    </header>
    <div className="map-surface">
      <div className="map-paper" data-zoom={zoom} data-pan={pan}
        style={{ minWidth: zoom ? Math.min(1500, columns * 36) : undefined }}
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
      {!filesOpen && <div className="map-size" role="group" aria-label="Розмір карти">
        <button type="button" aria-label="Зменшити розмір карти" disabled={sizeIndex === 0}
          onClick={() => changeSize(-1)}>−</button>
        <output aria-live="polite">{columns} × {rows}</output>
        <button type="button" aria-label="Збільшити розмір карти" disabled={sizeIndex === grids.length - 1}
          onClick={() => changeSize(1)}>+</button>
      </div>}
      <button aria-expanded={filesOpen} disabled={reading} onClick={e => {
        e.currentTarget.parentElement?.scrollTo(0, 0)
        setFileError('')
        setFilesOpen(!filesOpen)
      }}>{filesOpen ? '←' : 'JSON'}</button>
      {filesOpen ? <>
        <input hidden ref={fileInput} type="file" accept=".json,application/json"
          onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void loadFile(file)
          }} />
        <button disabled={reading} onClick={() => fileInput.current?.click()}>Імпорт</button>
        <button disabled={reading} onClick={download}>Експорт</button>
      </> : <>
      <button aria-pressed={zoom} onClick={() => { setZoom(!zoom); setPan(false) }}>{zoom ? 'Уся карта' : 'Збільшити'}</button>
      <button disabled={!zoom} aria-pressed={pan} onClick={() => setPan(!pan)}>Рухати</button>
      <button aria-pressed={!pan && tool === '.'} onClick={() => { setTool('.'); setPan(false) }}>Гумка</button>
      <button disabled={!history.length} onClick={() => {
        setLayout(history[history.length - 1])
        setHistory(history.slice(0, -1))
      }}>Скасувати</button>
      <button disabled={layout === blankMap} onClick={() => { remember(layout); setLayout(blankMap) }}>Очистити</button>
      </>}
    </div>
    <strong aria-live="polite">{fileError || (reading ? 'Читання карти…' :
      pan ? 'Перетягуйте карту' : tool === 'D' && !chestCount
        ? 'Скриня мерця · лише в однойменному режимі' : pieces.get(tool)?.label ?? 'Гумка')}</strong>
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
