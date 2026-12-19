import { describe, expect, it } from 'vitest'
import { HazariRoomCore } from './room-core.js'
import { smartSortHand } from '../src/game/ai.js'

describe('HazariRoomCore', () => {
  it('enforces atomic ROOM_FULL and supports reconnect tokens', () => {
    const room = new HazariRoomCore('K7P4MX')
    const host = room.initHost({ name: 'Alice', maxHumans: 2, targetScore: 1000 })
    expect(host.ok).toBe(true)

    const p2 = room.join({ name: 'Bob' })
    expect(p2.ok).toBe(true)
    expect(p2.seat).toBe(1)

    // 3rd human must be rejected with ROOM_FULL
    const p3 = room.join({ name: 'Charlie' })
    expect(p3.ok).toBe(false)
    expect(p3.code).toBe('ROOM_FULL')
    expect(p3.maxHumans).toBe(2)
    expect(p3.occupiedHumans).toBe(2)

    // Bob disconnecting and reconnecting with his token reclaims seat 1
    room.markDisconnected(1)
    expect(room.humans.find((h) => h.seat === 1).connected).toBe(false)

    const rejoined = room.join({ token: p2.token })
    expect(rejoined.ok).toBe(true)
    expect(rejoined.reconnected).toBe(true)
    expect(rejoined.seat).toBe(1)
  })

  it('auto-fills missing seats with bots and never leaks opponent hands', () => {
    const room = new HazariRoomCore('AB34CD')
    room.initHost({ name: 'Alice', maxHumans: 3, targetScore: 500 })
    room.join({ name: 'Bob' })
    // Start early with only 2 humans -> 2 bots auto-fill
    expect(room.startGame(0).ok).toBe(true)

    const view0 = room.projectForSeat(0)
    const view1 = room.projectForSeat(1)
    expect(view0.match.players.filter((p) => p.isBot)).toHaveLength(2)
    expect(view0.match.myHand).toHaveLength(13)
    expect(view1.match.myHand).toHaveLength(13)
    expect(view0.match.lastDeal).toBeNull()

    // Hands must be disjoint
    const ids0 = new Set(view0.match.myHand.map((c) => c.id))
    for (const card of view1.match.myHand) {
      expect(ids0.has(card.id)).toBe(false)
    }

    // Both submit; bots are already ready -> deal resolves to 360 pts
    expect(room.submitHand(0, smartSortHand(view0.match.myHand)).ok).toBe(true)
    expect(room.projectForSeat(1).match.lastDeal).toBeNull()

    const r2 = room.submitHand(1, smartSortHand(view1.match.myHand))
    expect(r2.ok).toBe(true)
    expect(r2.dealResolved).toBe(true)
    expect(room.projectForSeat(0).match.lastDeal.totalPoints).toBe(360)
  })

  it('allows host to let a bot play for a disconnected player', () => {
    const room = new HazariRoomCore('XY89ZT')
    room.initHost({ name: 'Alice', maxHumans: 2 })
    room.join({ name: 'Bob' })
    room.startGame(0)

    room.submitHand(0, smartSortHand(room.match.hands[0]))
    room.markDisconnected(1)
    const auto = room.autoPlayDisconnectedSeat(0, 1)
    expect(auto.ok).toBe(true)
    expect(auto.dealResolved).toBe(true)
    expect(room.match.phase).toBe('revealing')
  })

  it('supports sanitized live group chat messages and system notices', () => {
    const room = new HazariRoomCore('CH4T22')
    room.initHost({ name: 'Alice', maxHumans: 2 })
    room.join({ name: 'Bob' })

    expect(room.addChatMessage(0, '   ').ok).toBe(false)
    expect(room.addChatMessage(0, 'Hello everyone!').ok).toBe(true)
    expect(room.addChatMessage(1, 'Ready to play!').ok).toBe(true)
    expect(room.addChatMessage(9, 'Intruder').ok).toBe(false)

    const view = room.projectForSeat(1)
    expect(view.messages.some((m) => m.kind === 'system' && m.text.includes('Alice created'))).toBe(true)
    expect(view.messages.some((m) => m.kind === 'system' && m.text.includes('Bob joined'))).toBe(true)
    expect(view.messages.some((m) => m.kind === 'chat' && m.text === 'Hello everyone!')).toBe(true)
    expect(view.messages.some((m) => m.kind === 'chat' && m.text === 'Ready to play!')).toBe(true)
  })
})
