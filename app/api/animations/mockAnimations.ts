import type { BulletConfig, ReactionConfig } from '../../model/Animation/types'

// Values are taken from the legacy Animation/*.json configs.
export const mockBullets: Record<string, BulletConfig> = {
  pistolBullet: {
    name: 'pistolBullet',
    image: '/assets/Animation/Bullets/Images/pistolBullet.png',
    timePerCell: 70,
    size: 1.2,
  },
}

export const mockReactions: Record<string, ReactionConfig> = {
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
}
