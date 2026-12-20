'use client'

import { useEffect, useRef, useState } from 'react'
import fetchJson from '../../lib/fetchJson/fetchJson'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import type { FieldConfig } from '../../model/Field/types'
import { createStaticFromApi } from '../../model/Statics/StaticObject/createStatic'
import type { StaticApiData } from '../../model/Statics/StaticObject/types'
import type { View } from '../../shared/types'
import GameCanvas from '../GameCanvas/GameCanvas'
import SpriteLayer from '../SpriteLayer/SpriteLayer'
import type { Sprite } from '../SpriteLayer/types'
import './MapPreview.css'

interface PreviewData {
  fieldId: string
  config: FieldConfig
  sprites: Sprite[]
}

export default function MapPreview({ fieldId }: { fieldId: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<PreviewData | null>(null)
  const [error, setError] = useState<{ fieldId: string; message: string } | null>(null)
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 })
  const currentPreview = preview?.fieldId === fieldId ? preview : null

  useEffect(() => {
    const controller = new AbortController()

    async function loadPreview() {
      try {
        const config = await fetchJson<FieldConfig>(
          `/api/fields/${encodeURIComponent(fieldId)}`,
          controller.signal,
        )
        const placements = config.cells.flatMap((cell) =>
          cell.objects.flatMap((object) =>
            object.kind === 'static'
              ? [{ ...object, position: { x: cell.x, y: cell.y } }]
              : [],
          ),
        )
        const names = [...new Set(placements.map(({ name }) => name))]
        const definitions = await Promise.all(
          names.map(async (name) => {
            const data = await fetchJson<StaticApiData>(
              `/api/statics/${encodeURIComponent(name)}`,
              controller.signal,
            )
            return [name, data] as const
          }),
        )
        const objects = new Map(definitions)
        const sprites = placements.map(({ name, position, chest, fireLevel }) => {
          const definition = objects.get(name)
          if (!definition) throw new Error(`Не знайдено об'єкт "${name}".`)
          const object = createStaticFromApi(definition, chest)
          const fire = object.type === 'fire' ? fireLevel ?? 1 : undefined
          const src = fire === 3 ? definition.images.big : fire === 2 ? definition.images.mid : object.image
          const water = object.type === 'water' ? object.images : undefined
          const ice = object.type === 'ice' ? object.images : undefined
          return { src, size: object.size, position, fire, water, ice, powerStation: object.type === 'powerStation' }
        })

        if (!controller.signal.aborted) {
          setError(null)
          setPreview({ fieldId, config, sprites })
        }
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError({
            fieldId,
            message: loadError instanceof Error
              ? loadError.message
              : 'Не вдалося завантажити прев’ю карти.',
          })
        }
      }
    }

    loadPreview()
    return () => controller.abort()
  }, [fieldId])

  useEffect(() => {
    const container = containerRef.current
    if (!container || !currentPreview) return

    const updateView = () => {
      const { clientWidth: width, clientHeight: height } = container
      if (!width || !height) return
      const { config } = currentPreview
      const geometry = getFieldGeometry(config, width, height)
      const gridWidth = geometry.cellSize * config.grid.columns
      const gridHeight = geometry.cellSize * config.grid.rows
      const scale = 0.94 * Math.min(width / gridWidth, height / gridHeight)

      setView({
        scale,
        x: width / 2 - (geometry.gridX + gridWidth / 2) * scale,
        y: height / 2 - (geometry.gridY + gridHeight / 2) * scale,
      })
    }

    const observer = new ResizeObserver(updateView)
    observer.observe(container)
    updateView()
    return () => observer.disconnect()
  }, [currentPreview])

  const currentError = error?.fieldId === fieldId ? error.message : null

  return (
    <div className="map-preview" ref={containerRef}>
      {currentPreview ? (
        <>
          <GameCanvas config={currentPreview.config} view={view} />
          <SpriteLayer
            config={currentPreview.config}
            sprites={currentPreview.sprites}
            view={view}
            className="statics-canvas"
            label="Статичні об’єкти на карті"
          />
        </>
      ) : (
        <p role={currentError ? 'alert' : 'status'}>
          {currentError ?? 'Завантаження карти…'}
        </p>
      )}
    </div>
  )
}
