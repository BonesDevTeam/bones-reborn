import { NextResponse } from 'next/server'
import { resolveField } from './resolveField'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const field = resolveField(id)

  if (!field) {
    return NextResponse.json({ error: `Field "${id}" not found.` }, { status: 404 })
  }

  return NextResponse.json(field)
}
