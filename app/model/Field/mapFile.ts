import { deckFor, grids, validMap } from './customMap'

export function exportMap(layout: string) {
  const { columns, rows } = deckFor(layout).grid
  const lines = Array.from({ length: rows }, (_, y) =>
    layout.slice(y * columns, (y + 1) * columns))
  return JSON.stringify({ format: 'bones-map', version: 1, rows: lines }, null, 2)
}

export function importMap(text: string): string {
  const data = JSON.parse(text)
  if (data?.format !== 'bones-map' || data.version !== 1) {
    throw new Error('Непідтримуваний формат або версія карти Bones.')
  }
  const lines: unknown = data.rows
  if (!Array.isArray(lines) || !grids.some(({ columns, rows }) => lines.length === rows &&
      lines.every(line => typeof line === 'string' && line.length === columns))) {
    throw new Error('Потрібна карта з пропорцією 3:2 розміром від 12 × 8 до 60 × 40.')
  }
  const layout = lines.join('')
  if (!validMap(layout, 0)) throw new Error('Карта містить невідомі об’єкти.')
  return layout
}
