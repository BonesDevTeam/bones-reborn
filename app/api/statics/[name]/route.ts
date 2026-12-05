import { NextResponse } from 'next/server'
import mockStatics from './mockStatics'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params
  const staticObject = mockStatics[name]

  if (!staticObject) {
    return NextResponse.json(
      { error: `Static "${name}" not found.` },
      { status: 404 },
    )
  }

  return NextResponse.json(staticObject)
}
