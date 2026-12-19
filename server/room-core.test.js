import { describe, expect, it } from 'vitest'
import { HazariRoomCore } from './room-core.js'
import { smartSortHand } from '../src/game/ai.js'

describe('HazariRoomCore (humans only — no bots)', () => {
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

  it('never adds bots and requires at least 2 real friends to start', () => {
    const room = new HazariRoomCore('AB34CD')
    room.initHost({ name: 'Alice', maxHumans: 3, targetScore: 500 })
    expect(room.projectForSeat(0).lobbySeats).toHaveLength(3)
    expect(room.projectForSeat(0).lobbySeats.every((s) => s.type !== 'bot')).toBe(true)

    // Cannot start alone
    expect(room.startGame(0).ok).toBe(false)

    room.join({ name: 'Bob' })
    // Starts cleanly with 2 real humans and zero bots
    expect(room.startGame(0).ok).toBe(true)

    const view0 = room.projectForSeat(0)
    const view1 = room.projectForSeat(1)
    expect(view0.match.players).toHaveLength(2)
    expect(view0.match.players.some((p) => p.isBot)).toBe(false)
    expect(view0.match.myHand).toHaveLength(13)
    expect(view1.match.myHand).toHaveLength(13)
    expect(view0.match.lastDeal).toBeNull()

    // Hands must be disjoint
    const ids0 = new Set(view0.match.myHand.map((c) => c.id))
    for (const card of view1.match.myHand) {
      expect(ids0.has(card.id)).toBe(false)
    }

    const expectedTotal =
      view0.match.myHand.reduce((s, c) => s + c.points, 0) +
      view1.match.myHand.reduce((s, c) => s + c.points, 0)

    expect(room.submitHand(0, smartSortHand(view0.match.myHand)).ok).toBe(true)
    expect(room.projectForSeat(1).match.lastDeal).toBeNull()

    const r2 = room.submitHand(1, smartSortHand(view1.match.myHand))
    expect(r2.ok).toBe(true)
    expect(r2.dealResolved).toBe(true)
    expect(room.projectForSeat(0).match.lastDeal.totalPoints).toBe(expectedTotal)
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

  it('round-trips room state cleanly through Durable Object snapshots', () => {
    const room = new HazariRoomCore('SN4P12')
    const host = room.initHost({ name: 'Alice', maxHumans: 2, targetScore: 500 })
    const p2 = room.join({ name: 'Bob' })
    room.addChatMessage(0, 'BRB sharing link!')
    room.markDisconnected(0)

    const restored = HazariRoomCore.fromSnapshot(room.toSnapshot())
    expect(restored.code).toBe('SN4P12')
    expect(restored.humans).toHaveLength(2)
    expect(restored.messages.some((m) => m.text === 'BRB sharing link!')).toBe(true)

    const re = restored.join({ token: host.token })
    expect(re.ok).toBe(true)
    expect(re.reconnected).toBe(true)
    expect(re.seat).toBe(0)
    expect(restored.humans[1].token).toBe(p2.token)
  })
})
