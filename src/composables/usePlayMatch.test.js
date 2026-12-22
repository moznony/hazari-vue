import { beforeEach, describe, expect, it } from 'vitest'
import { usePlayMatch } from './usePlayMatch'
import { smartSortHand } from '../game/ai'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  }
}

describe('usePlayMatch single-deal undo, redo, and restart', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage()
  })

  it('undoes by one deal and redoes back to the exact reveal state', () => {
    const match = usePlayMatch()
    match.startMatch('Alice')
    expect(match.canUndo.value).toBe(false)
    expect(match.canRedo.value).toBe(false)

    const deal1HandIds = match.view.value.myHand.map((c) => c.id)
    const groups = smartSortHand(match.view.value.myHand)
    const res = match.submitHand(groups)
    expect(res.ok).toBe(true)
    const revealedScores = match.view.value.players.map((p) => p.score)
    expect(match.view.value.phase).toBe('revealing')
    expect(match.canUndo.value).toBe(true)
    expect(match.canRedo.value).toBe(false)

    // Undo back to Deal 1 arranging (unlocked)
    expect(match.undoDeal()).toBe(true)
    expect(match.view.value.phase).toBe('arranging')
    expect(match.view.value.dealNumber).toBe(1)
    expect(match.view.value.players.every((p) => p.score === 0)).toBe(true)
    expect(match.view.value.players[0].ready).toBe(false)
    expect(match.view.value.myHand.map((c) => c.id)).toEqual(deal1HandIds)
    expect(match.view.value.myArrangement.map((g) => g.map((c) => c.id))).toEqual(
      groups.map((g) => g.map((c) => c.id))
    )
    expect(match.canUndo.value).toBe(false)
    expect(match.canRedo.value).toBe(true)

    // Redo restores exact reveal state and scores
    expect(match.redoDeal()).toBe(true)
    expect(match.view.value.phase).toBe('revealing')
    expect(match.view.value.players.map((p) => p.score)).toEqual(revealedScores)
    expect(match.canUndo.value).toBe(true)
    expect(match.canRedo.value).toBe(false)
  })

  it('caps undo to one deal back (never all the way to Deal 1) and supports redo across deals', () => {
    const match = usePlayMatch()
    match.startMatch('Bob')
    const botNames = match.view.value.players.slice(1).map((p) => p.name)

    // Deal 1 -> Deal 2 -> Deal 3
    match.submitHand(smartSortHand(match.view.value.myHand))
    match.finishReveal()
    match.submitHand(smartSortHand(match.view.value.myHand))
    const scoresAfterDeal2 = match.view.value.players.map((p) => p.score)
    match.finishReveal()
    expect(match.view.value.dealNumber).toBe(3)

    // Undo from Deal 3 arranging -> goes back 1 deal only (Deal 2 arranging), cannot undo to Deal 1
    expect(match.undoDeal()).toBe(true)
    expect(match.view.value.dealNumber).toBe(2)
    expect(match.view.value.phase).toBe('arranging')
    expect(match.canUndo.value).toBe(false)
    expect(match.undoDeal()).toBe(false)
    expect(match.canRedo.value).toBe(true)
    expect(match.redoTargetDeal.value).toBe(3)

    // Redo returns straight to Deal 3 arranging with Deal 2 scores preserved
    expect(match.redoDeal()).toBe(true)
    expect(match.view.value.dealNumber).toBe(3)
    expect(match.view.value.phase).toBe('arranging')
    expect(match.view.value.players.map((p) => p.score)).toEqual(scoresAfterDeal2)

    // Submitting a new hand clears redo
    match.undoDeal()
    expect(match.canRedo.value).toBe(true)
    match.submitHand(smartSortHand(match.view.value.myHand))
    expect(match.canRedo.value).toBe(false)

    // Restart keeps same opponents and clears undo/redo
    match.restartMatch()
    expect(match.view.value.dealNumber).toBe(1)
    expect(match.view.value.players.every((p) => p.score === 0)).toBe(true)
    expect(match.view.value.players.slice(1).map((p) => p.name)).toEqual(botNames)
    expect(match.canUndo.value).toBe(false)
    expect(match.canRedo.value).toBe(false)
  })
})
