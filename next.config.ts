import { execFileSync } from 'node:child_process'
import type { NextConfig } from 'next'

const gameVersion = execFileSync(
  'git',
  ['log', '-1', '--date=format:%y%m%d%H%M', '--format=%cd'],
  { encoding: 'utf8' },
).trim()

if (!/^\d{10}$/.test(gameVersion)) {
  throw new Error('Не вдалося визначити версію гри з часу останнього коміту.')
}

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_GAME_VERSION: gameVersion,
  },
}

export default nextConfig
