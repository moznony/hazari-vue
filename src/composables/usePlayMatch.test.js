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

describe('usePlayMatch undo and restart', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage()
  })

  it('undoes a single deal right after submission and restores exact groups and zero scores', () => {
    const match = usePlayMatch()
    match.startMatch('Alice')
    expect(match.canUndo.value).toBe(false)

    const deal1HandIds = match.view.value.myHand.map((c) => c.id)
    const groups = smartSortHand(match.view.value.myHand)
    const res = match.submitHand(groups)
    expect(res.ok).toBe(true)
    expect(match.view.value.phase).toBe('revealing')
    expect(match.canUndo.value).toBe(true)
    expect(match.undoTargetDeal.value).toBe(1)

    const undone = match.undoDeal()
    expect(undone).toBe(true)
    expect(match.view.value.phase).toBe('arranging')
    expect(match.view.value.dealNumber).toBe(1)
    expect(match.view.value.players.every((p) => p.score === 0)).toBe(true)
    expect(match.view.value.players[0].ready).toBe(false)
    expect(match.view.value.myHand.map((c) => c.id)).toEqual(deal1HandIds)
    expect(match.view.value.myArrangement.map((g) => g.map((c) => c.id))).toEqual(
      groups.map((g) => g.map((c) => c.id))
    )
    expect(match.canUndo.value).toBe(false)
  })

  it('steps back across multiple deals and restarts cleanly with the same bots', () => {
    const match = usePlayMatch()
    match.startMatch('Bob')
    const botNames = match.view.value.players.slice(1).map((p) => p.name)

    // Submit Deal 1 -> advance to Deal 2 -> submit Deal 2
    match.submitHand(smartSortHand(match.view.value.myHand))
    const scoresAfterDeal1 = match.view.value.players.map((p) => p.score)
    match.finishReveal()
    expect(match.view.value.dealNumber).toBe(2)

    match.submitHand(smartSortHand(match.view.value.myHand))
    expect(match.undoCount.value).toBe(2)
    expect(match.undoTargetDeal.value).toBe(2)

    // Undo Deal 2 -> back to Deal 2 arranging with Deal 1 scores intact
    match.undoDeal()
    expect(match.view.value.dealNumber).toBe(2)
    expect(match.view.value.phase).toBe('arranging')
    expect(match.view.value.players.map((p) => p.score)).toEqual(scoresAfterDeal1)

    // Undo Deal 1 -> back to Deal 1 arranging with all zeros
    match.undoDeal()
    expect(match.view.value.dealNumber).toBe(1)
    expect(match.view.value.players.every((p) => p.score === 0)).toBe(true)
    expect(match.canUndo.value).toBe(false)

    // Restart keeps same opponents and resets scores + history
    match.submitHand(smartSortHand(match.view.value.myHand))
    expect(match.canUndo.value).toBe(true)
    match.restartMatch()
    expect(match.view.value.dealNumber).toBe(1)
    expect(match.view.value.phase).toBe('arranging')
    expect(match.view.value.players.every((p) => p.score === 0)).toBe(true)
    expect(match.view.value.players.slice(1).map((p) => p.name)).toEqual(botNames)
    expect(match.canUndo.value).toBe(false)
  })
})
