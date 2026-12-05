import { NextResponse } from 'next/server'
import mockPlayers from './mockPlayers'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params
  const player = mockPlayers[name]

  if (!player) {
    return NextResponse.json(
      { error: `Player "${name}" not found.` },
      { status: 404 },
    )
  }

  return NextResponse.json(player)
}
