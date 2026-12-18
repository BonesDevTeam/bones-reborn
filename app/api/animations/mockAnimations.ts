import type { BulletConfig, ReactionConfig } from '../../model/Animation/types'

// Values are taken from the legacy Animation/*.json configs.
export const mockBullets: Record<string, BulletConfig> = {
  rocket: {
    name: 'rocket',
    image: '/assets/Animation/Bullets/Images/rocket.png',
    timePerCell: 145,
    size: 1.2,
  },
  razeRocket: {
    name: 'razeRocket',
    image: '/assets/Animation/Bullets/Images/razeRocket.png',
    timePerCell: 100,
    size: 1.2,
  },
  fireBullet: {
    name: 'fireBullet',
    image: '/assets/Animation/Bullets/Images/fireBullet.png',
    timePerCell: 70,
    size: 1,
    animation: { frames: 8, timeForFrame: 65 },
  },
  oilBullet: {
    name: 'oilBullet',
    image: '/assets/Animation/Bullets/Images/oilBullet.png',
    timePerCell: 125,
    size: 1.2,
  },
  rumFlip: {
    name: 'rumFlip',
    image: '/assets/Animation/Bullets/Images/rumFlip.png',
    timePerCell: 100,
    size: 1.2,
    animation: { frames: 7, timeForFrame: 70 },
  },
  dynamiteFlip: {
    name: 'dynamiteFlip',
    image: '/assets/Animation/Bullets/Images/dynamiteFlip.png',
    timePerCell: 130,
    size: 1.2,
    animation: { frames: 6, timeForFrame: 75 },
  },
  pistolBullet: {
    name: 'pistolBullet',
    image: '/assets/Animation/Bullets/Images/pistolBullet.png',
    timePerCell: 70,
    size: 1.2,
  },
}

export const mockReactions: Record<string, ReactionConfig> = {
  holeWater: {
    name: 'holeWater', image: '/assets/Animation/Reactions/Images/holeWater.png',
    frames: 17, timeForFrame: 65, splashRange: 0.65, offsetY: -0.5,
  },
  waterBubble: {
    name: 'waterBubble', image: '/assets/Animation/Reactions/Images/waterBubble.png',
    frames: 11, timeForFrame: 45, splashRange: 0.25,
  },
  buildingBoards: {
    name: 'buildingBoards',
    image: '/assets/Animation/Reactions/Images/buildingBoards.png',
    frames: 9,
    timeForFrame: 100,
    splashRange: 0.15,
  },
  explosion: {
    name: 'explosion',
    image: '/assets/Animation/Reactions/Images/explosion.png',
    frames: 7,
    timeForFrame: 75,
    splashRange: 0.25,
  },
  blood: {
    name: 'blood',
    image: '/assets/Animation/Reactions/Images/blood.png',
    frames: 7,
    timeForFrame: 85,
    splashRange: 0.17,
  },
  airPoof: {
    name: 'airPoof',
    image: '/assets/Animation/Reactions/Images/airPoof.png',
    frames: 7,
    timeForFrame: 90,
    splashRange: 0.36,
  },
  eating: {
    name: 'eating',
    image: '/assets/Animation/Reactions/Images/eating.png',
    frames: 11,
    timeForFrame: 80,
    splashRange: 0.12,
  },
  oilSplash: {
    name: 'oilSplash',
    image: '/assets/Animation/Reactions/Images/oilSplash.png',
    frames: 13,
    timeForFrame: 65,
    splashRange: 0.35,
  },
  fireSplash: {
    name: 'fireSplash',
    image: '/assets/Animation/Reactions/Images/fireSplash.png',
    frames: 13,
    timeForFrame: 19,
    splashRange: 0,
  },
}
