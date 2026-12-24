import reduce, {
  applyShot, endTurn, getMoveTarget, getShotTargets, movePlayer, selectItem,
  useMapTeleport, useMovementRestorer, clearMovementRestorationEffect,
  getStaticInstallerPlacementTargets, getOilPatchPositions, installStatic,
  openChest, collectDoubloon, equipArmor, discardItem, useHealingItem, getCoreBounceTargets, throwCore,
  rocketEvent, setBusy, finishImpact,
} from '../store/gameSlice/gameSlice'
import type { GameState } from '../store/gameSlice/types'
import Player from '../model/Characters/Player/Player'
import type { Point } from '../shared/types'
import RangedWeapon from '../model/Items/RangedWeapon/RangedWeapon'
import Weapon from '../model/Items/Weapon/Weapon'
import RazeGun from '../model/Items/RazeGun/RazeGun'
import { mockBullets, mockReactions } from '../api/animations/mockAnimations'
import { createItemFromJSON } from '../model/Items/Item/createItem'
import items from '../api/items/[name]/mockItems'

import getGameResult from '../model/Field/gameResult'
import { coreFuse, scatterCore, occupiedCells } from '../model/Statics/Core/bombardment'
import FireGun from '../model/Items/FireGun/FireGun'
import RocketLauncher from '../model/Items/RocketLauncher/RocketLauncher'
import FloorMop from '../model/Items/FloorMop/FloorMop'
import RumBottle from '../model/Items/RumBottle/RumBottle'
import randomElement from '../lib/randomElement/randomElement'
import getNextMove from '../lib/ai/getNextMove'
import Stairs from '../model/Statics/Stairs/Stairs'
import Rifle from '../model/Items/Rifle/Rifle'
import { planRatAction } from '../model/Characters/Rat/Rat'
import { planVolley } from '../model/Statics/Core/bombardment'
import { slideStep, clearExplosionEffect, floodTile, finishFlood, landVolley, cannonImpact,
  activateStairs, performRatAction, getItemBlockReason } from '../store/gameSlice/gameSlice'
import { stompNest, clearOilStepEffect, clearFireStepEffect } from '../store/gameSlice/gameSlice'
import StaticInstaller from '../model/Items/StaticInstaller/StaticInstaller'
import { templates, template } from './createGame'
import type { Command, Transition } from './types'

export function play(game: GameState, command: Command, captureStages = false): Transition | undefined {
  const { op, x, y, index } = command
  if (getGameResult(game) || game.isBusy || game.explosionEffect || game.cannonShot || game.flood || game.slide) return
  if (op === 'end') return { game: reduce(game, endTurn()) }
  const slot = game.players[game.currentPlayerIndex]
  const validIndex = typeof index === 'number' && Number.isInteger(index) && !!slot.data.inventory[index]
  if (op === 'select' && (validIndex || index === null)) {
    return { game: reduce(game, selectItem(index)) }
  }
  if (op === 'equip' && validIndex) return { game: reduce(game, equipArmor(index)) }
  if (op === 'discard' && validIndex) return { game: reduce(game, discardItem(index)) }
  if (op === 'heal' && ['head','body','arms','legs'].includes(command.part ?? '')) {
    return { game: reduce(game, useHealingItem(command.part as 'head'|'body'|'arms'|'legs')) }
  }
  if (op === 'restore' && validIndex) {
    const restored = reduce(game, useMovementRestorer(index))
    if (restored === game) return
    return { game: reduce(restored, clearMovementRestorationEffect()),
      shot: { ambient: true, from: slot.position, to: slot.position, reaction: mockReactions.eating } }
  }
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isInteger(x) || !Number.isInteger(y)) return
  if (op === 'stomp' && game.stolenChests != null) return { game: reduce(game, stompNest({ x, y })) }
  if (op === 'chest') {
    if (game.treasure && game.statics.some(s => s.data.type === 'doubloonGenerator' &&
        s.position.x === x && s.position.y === y)) {
      return { game: reduce(game, collectDoubloon({ position: { x, y }, roll: Math.random() })) }
    }
    const name = game.statics.find(s => s.position.x === x && s.position.y === y && s.data.chest)?.data.chest?.remainingItems[0]
    if (name && items[name]) return { game: reduce(game, openChest({position:{x,y}, item: items[name]})) }
    return
  }
  if (op === 'move' && Math.abs(x) + Math.abs(y) === 1 && game.activeItemIndex === null) {
    const delta = { x, y }
    if (getMoveTarget(game, delta)) return { game: reduce(game, movePlayer({ delta })) }
  }
  if (game.activeItemIndex === null) return
  const active = slot.data.inventory[game.activeItemIndex]
  if (op === 'teleport' && Math.abs(x) + Math.abs(y) === 1) {
    return { game: reduce(game, useMapTeleport({ delta: { x, y } })) }
  }
  if (op === 'install') {
    const position = getStaticInstallerPlacementTargets(game).find(p => p.x === x && p.y === y)
    if (!position) return
    const oil = active.type === 'oilTanker'
    if (active.type === 'coreThrower' && game.fieldSize) {
      const landing = scatterCore(position, game.fieldSize, occupiedCells(game))
      const bounce = randomElement(getCoreBounceTargets(game, landing))
      const to = bounce ?? landing
      const next = reduce(reduce(game, setBusy(true)), throwCore({ target: position, landing, position: to,
        data: templates.core, fuseTurnsRemaining: coreFuse(game) }))
      return { game: reduce(next, setBusy(false)), shot: { from: slot.position, to, coreFlight: true,
        flightPath: bounce ? [slot.position, landing, bounce] : [slot.position, landing],
        bounce: !!bounce, bullet: mockBullets.dynamiteFlip, reaction: mockReactions.airPoof } }
    }
    const installer = createItemFromJSON(active)
    if (!(installer instanceof StaticInstaller)) return
    const data = templates[installer.staticName] ?? template(installer.staticName)
    if (!oil && !(installer instanceof FireGun)) return { game: reduce(game, installStatic({ position, data })) }
    const oilDrops = oil ? getOilPatchPositions(game, position) : undefined
    const flames = active.type === 'fireGun' && game.fieldSize
      ? FireGun.getFlames(slot.position, position, game.fieldSize).map(f => f.position) : undefined
    return {
      game: reduce(game, installStatic({ position, data, oilDrops })),
      shot: { from: slot.position, to: position, extraBulletTargets: oilDrops?.slice(1),
        reactionCenters: oilDrops ?? flames, bullet: oil ? mockBullets.oilBullet : flames ? mockBullets.fireBullet : undefined,
        reaction: oil ? mockReactions.oilSplash : mockReactions.fireSplash },
    }
  }
  if (op !== 'shoot') return
  const target = getShotTargets(game).find(t => t.position.x === x && t.position.y === y)
  if (!target) return
  const weapon = createItemFromJSON(active)
  if (weapon instanceof FloorMop) {
    const next = reduce(reduce(game, setBusy(true)), applyShot({ target: target.position, kind: target.kind, damage: 0 }))
    return {
      game: reduce(next, target.kind === 'player' ? finishImpact(Math.random()) : setBusy(false)),
      shot: { from: slot.position, to: target.position, reaction: weapon.reactions![target.kind] },
    }
  }
  if (!(weapon instanceof Weapon)) return
  const from = slot.position
  if (weapon instanceof RocketLauncher) {
    const rocketHits = weapon.rollHits(game, target.position)
    const next = reduce(reduce(game, setBusy(true)), applyShot({ target: target.position, kind: 'static', damage: 0,
      explosionSeed: Math.random(), rocketHits }))
    return { game: reduce(next, finishImpact(Math.random())), shot: { from, to: target.position,
      bullet: weapon.bullet, reaction: weapon.reactions.static, impactHits: rocketHits, arcHeight: 1.5 } }
  }
  if (weapon instanceof RazeGun) {
    const { end, events } = weapon.plan(game, target.position)
    let next = reduce(game, setBusy(true))
    next = reduce(next, applyShot({ target: target.position, kind: target.kind, damage: 0 }))
    const stages: GameState[] = []
    for (const event of events) {
      next = reduce(next, rocketEvent(event))
      if (captureStages) stages.push(next)
    }
    return {
      stages,
      game: reduce(next, finishImpact(Math.random())),
      shot: { from, to: end, bullet: weapon.bullet, reaction: weapon.reactions.player,
        reactionCenters: [], events: events.map(e => ({
          at: e.at, position: e.position, reaction: e.kind === 'push' ? undefined : weapon.reactions[e.kind],
          hitBodyPart: e.kind === 'player' ? e.part : undefined,
        })) },
    }
  }
  const buildTemplate = target.work === 'patch' || target.work === 'boards' ? templates.boards
    : target.work === 'box' ? templates.box : undefined
  const healedBodyPart = weapon instanceof RumBottle ? randomElement(Player.fromJSON(slot.data).woundedBodyParts) : null
  const bodyPart = target.kind === 'player'
    ? weapon.rollBodyPart(Math.abs(x - from.x) + Math.abs(y - from.y)) : undefined
  const damage = target.kind === 'player' ? weapon.stats.playerDamage : weapon.rollDamage()
  return {
    game: reduce(game, applyShot({ target: target.position, kind: target.kind, bodyPart, damage, buildTemplate, healedBodyPart })),
    shot: { from, to: target.position, hitBodyPart: bodyPart, bullet: weapon.bullet,
      reaction: bodyPart === null ? weapon.reactions.miss : weapon.reactions[target.kind] },
  }
}

export function automatic(game: GameState, captureStages = false): Transition | undefined {
  const seed = Math.random()
  if (game.explosionEffect) {
    const { centers, reaction } = game.explosionEffect
    return { game: reduce(game, clearExplosionEffect()), shot: {
      from: centers[0], to: centers[0], reactionCenters: centers, reaction,
    } }
  }
  if (getGameResult(game)) return game.isBusy ? { game: reduce(game, setBusy(false)) } : undefined
  if (game.slide) return { game: reduce(game, slideStep(seed)) }
  const step = game.fireStepEffect ?? game.oilStepEffect
  if (step) return {
    game: reduce(game, game.fireStepEffect ? clearFireStepEffect() : clearOilStepEffect()),
    shot: { ambient: true, from: step, to: step, reaction: game.fireStepEffect ? mockReactions.fireSplash : mockReactions.oilSplash },
  }
  if (game.flood) {
    const { holes, paths } = game.flood
    const events = paths.flatMap((path, pathIndex) => path.slice(1).map((position, i) => ({
      position, pathIndex, step: i + 1, at: 780 + i * 300 * Math.min(1, 8 / path.length),
      reaction: mockReactions.waterBubble,
    }))).sort((a,b) => a.at - b.at)
    const stages: GameState[] = []
    for (const event of events) {
      game = reduce(game, floodTile(event))
      if (captureStages) stages.push(game)
    }
    return { stages, game: reduce(game, finishFlood(seed)), shot: holes.length ? {
      flood: true, from: holes[0], to: holes[0], reactionCenters: holes, reaction: mockReactions.holeWater, events,
    } : undefined }
  }
  if (game.pendingCores) {
    const shots = planVolley(game)
    const next = reduce(game, landVolley({ data: templates.core, shots }))
    return { game: reduce(next, setBusy(false)), shot: shots.length ? {
      coreFlight: true, from: shots[0].path[0], to: shots[0].position,
      volleyPaths: shots.map(s => s.path), reactionCenters: shots.map(s => s.position),
      bullet: mockBullets.dynamiteFlip, reaction: mockReactions.airPoof,
    } : undefined }
  }
  if (game.cannonShot) {
    const { from, to, weapon: name } = game.cannonShot
    const item = items[name]
    const weapon = createItemFromJSON(item)
    const index = game.players.findIndex(p => p.data.lives > 0 && !p.isRespawning &&
      p.position.x === to.x && p.position.y === to.y)
    const part = weapon instanceof Rifle && index >= 0
      ? weapon.rollBodyPart(Math.max(Math.abs(from.x-to.x), Math.abs(from.y-to.y))) : null
    const hits = weapon instanceof RocketLauncher ? weapon.rollHits(game, to)
      : part ? [{ index, position: to, part }] : []
    const drops = weapon instanceof Weapon ? undefined : getOilPatchPositions(game, to)
    const next = reduce(game, cannonImpact({ item, hits, seed, drops, oil: templates.oil }))
    const shot = weapon instanceof Weapon ? {
      from, to, bullet: weapon.bullet, impactHits: hits,
      reaction: part ? weapon.reactions.player : index < 0 || weapon instanceof RocketLauncher
        ? weapon.reactions.static : weapon.reactions.miss,
    } : { from, to, bullet: mockBullets.oilBullet, reaction: mockReactions.oilSplash,
      extraBulletTargets: drops?.slice(1), reactionCenters: drops }
    return { game: reduce(next, finishImpact(seed)), shot }
  }
  if (game.isBusy) return { game: reduce(game, setBusy(false)) }
  for (const [playerIndex, p] of game.players.entries()) {
    if (p.rat || p.isRespawning || p.data.lives <= 0) continue
    const destination = Stairs.getDestination(game, p.position, playerIndex)
    if (destination) {
      const moved = reduce(game, activateStairs({ playerIndex, destination }))
      if (moved === game) continue
      return {
        stairs: { playerIndex, from: p.position, to: destination },
        game: reduce({ ...moved, escapePlan: undefined }, setBusy(false)),
      }
    }
  }
  const slot = game.players[game.currentPlayerIndex]
  const end = () => ({ game: reduce(game, endTurn()) })
  if (slot.data.lives <= 0 || slot.isRespawning) return end()
  if (slot.controller !== 'ai') return
  if (slot.rat) {
    const action = planRatAction(game)
    if (action.kind === 'wait') return end()
    if (action.kind !== 'move') return { game: reduce(game, performRatAction(action)) }
    return getMoveTarget(game, action.delta) ? { game: reduce(game, movePlayer({ delta: action.delta })) } : end()
  }
  const hasAmmo = slot.data.inventory.some(data => {
    const item = createItemFromJSON(data)
    return item instanceof RangedWeapon && item.canUse
  })
  const index = hasAmmo ? slot.data.inventory.findIndex((item, n) =>
    createItemFromJSON(item) instanceof Weapon && !getItemBlockReason(game, n)) : -1
  if (index >= 0) {
    if (game.activeItemIndex !== index) game = reduce(game, selectItem(index))
    const distance = (p: Point) => Math.abs(p.x - slot.position.x) + Math.abs(p.y - slot.position.y)
    const target = getShotTargets(game).filter(t => t.kind === 'player')
      .sort((a, b) => distance(a.position) - distance(b.position))[0]
    if (target) return play(game, { op: 'shoot', ...target.position }, captureStages) ?? end()
  }
  const previous = game.escapePlan
  const stairs = previous?.actor === game.currentPlayerIndex && previous.round === game.turnNumber
    ? previous.target : undefined
  let plan = hasAmmo ? getNextMove(game, 'approach')
    : stairs ? getNextMove(game, 'stairs', stairs) : getNextMove(game, 'escape')
  if (!hasAmmo && stairs && !plan.delta) plan = getNextMove(game, 'escape')
  if (!plan.delta || !getMoveTarget(game, plan.delta)) return end()
  const target = plan.stairsTarget ?? (!hasAmmo ? stairs : undefined)
  const next = reduce(game, movePlayer({ delta: plan.delta }))
  return { game: { ...next, escapePlan: target ? {
    actor: game.currentPlayerIndex, round: game.turnNumber, target,
  } : undefined } }
}
