import { NextResponse } from 'next/server'
import mockPlayers from './[name]/mockPlayers'

export async function GET() {
  return NextResponse.json(
    Object.values(mockPlayers).map(({ name, displayName, image }) => ({
      name,
      displayName,
      image,
    })),
  )
}
