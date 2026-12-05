import { NextResponse } from 'next/server'
import mockItems from './mockItems'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params
  const item = mockItems[name]

  if (!item) {
    return NextResponse.json(
      { error: `Item "${name}" not found.` },
      { status: 404 },
    )
  }

  return NextResponse.json(item)
}
