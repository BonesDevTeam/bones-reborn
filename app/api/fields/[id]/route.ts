import { NextResponse } from 'next/server'
import mockFields from './mockFields'
import { MAX_SAILORS } from '../../../model/Field/limits'
import randomField from './maps/randomField'
import ratRun from './maps/ratRun'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (['rats', 'narrows', 'smugglers', 'ratBastion', 'ratFlagship'].includes(id)) return NextResponse.json(ratRun(id))
  const rats = /^(?:rats|narrows|smugglers|ratBastion|ratFlagship)-(\d{1,10})-([1-9]|10)$/.exec(id)
  if (rats) return NextResponse.json(ratRun(id, Number(rats[1]), Number(rats[2])))
  const arena = /^pvp-random-(\d{1,10})-([1-9]\d?)$/.exec(id)
  if (arena && Number(arena[2]) <= MAX_SAILORS + 25) {
    return NextResponse.json(randomField(id, Number(arena[1]), Number(arena[2]), 0))
  }
  const layout = /^random-(\d{1,10})-([1-9]\d*)$/.exec(id)
  if (layout && Number(layout[2]) <= MAX_SAILORS) {
    return NextResponse.json(randomField(id, Number(layout[1]), Number(layout[2])))
  }
  const field = mockFields[id]

  if (!field) {
    return NextResponse.json({ error: `Field "${id}" not found.` }, { status: 404 })
  }

  return NextResponse.json(field)
}
