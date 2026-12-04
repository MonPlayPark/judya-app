import { describe, expect, it } from 'vitest';
import { sampleRootV3 } from './fixtures';
import type { Order, OrderLine, Root } from './schema';
import { monthLabel, monthSpend, SHARED_NAME, spendMonths, UNKNOWN_PERSON } from './spending';

const base = sampleRootV3();
const personOf = (aid: string): string => base.persons.find((p) => p.id === base.assignments.find((a) => a.id === aid)!.personId)!.name;
const a1 = base.assignments.find((a) => a.medicationId === 'm1')!;
const other = base.assignments.find((a) => a.personId !== a1.personId)!;
const medLine = (shares: [string, number][], over: Partial<OrderLine> = {}): OrderLine => ({
  source: { kind: 'med', medicationId: 'm1', shares: shares.map(([assignmentId, qty]) => ({ assignmentId, qty })) },
  qtyOrdered: 2, sellUnit: 'แผง', perSellUnit: 10, unitPrice: 100, qtyReceived: 2, leftover: null, ...over,
});
const order = (id: string, createdAt: string, lines: OrderLine[], over: Partial<Order> = {}): Order => ({
  id, shopId: 's1', shopName: 'ร้านตัวอย่าง', createdAt, status: 'received', includeShipping: false, lines, ...over,
});
const withOrders = (orders: Order[]): Root => ({ ...base, orders });

describe('monthly medicine spending (owner request 4 ธ.ค. 2569)', () => {
  it('month label in Thai, Buddhist year', () => {
    expect(monthLabel('2026-12')).toBe('ธันวาคม 2569');
  });
  it('months: only received / partial orders, by Bangkok day, newest first', () => {
    const r = withOrders([
      order('o1', '2026-11-30T20:00:00Z', [medLine([[a1.id, 20]])]), // 1 Dec in Bangkok
      order('o2', '2026-10-05T10:00:00+07:00', [medLine([[a1.id, 20]])]),
      order('o3', '2026-09-05T10:00:00+07:00', [medLine([[a1.id, 20]])], { status: 'waiting' }),
    ]);
    expect(spendMonths(r)).toEqual(['2026-12', '2026-10']);
  });
  it('one person: price x received, plus shipping; a line with no price is counted as unpriced', () => {
    const r = withOrders([
      order('o1', '2026-12-02T10:00:00+07:00', [medLine([[a1.id, 20]], { qtyReceived: 1 }), medLine([[a1.id, 20]], { unitPrice: undefined })], { includeShipping: true, shippingFee: 80 }),
    ]);
    const s = monthSpend(r, '2026-12');
    expect(s.groups).toEqual([{ key: `p:${a1.personId}`, name: personOf(a1.id), amount: 100, items: [{ name: expect.any(String), amount: 100 }] }]);
    expect(s.shipping).toBe(80);
    expect(s.total).toBe(180);
    expect(s.unpriced).toBe(1);
  });
  it('a medicine for two people is split by their share; house / typed lines are shared; an unknown person is named so', () => {
    const r = withOrders([
      order('o1', '2026-12-02T10:00:00+07:00', [
        medLine([[a1.id, 30], [other.id, 10]]), // 200 -> 150 / 50
        { source: { kind: 'free', name: 'ยาตัวอย่างพิมพ์เอง' }, qtyOrdered: 1, sellUnit: 'กล่อง', unitPrice: 40, qtyReceived: 1, leftover: null },
        medLine([['gone', 10]], { unitPrice: 10, qtyReceived: 1 }),
      ]),
    ]);
    const s = monthSpend(r, '2026-12');
    const by = Object.fromEntries(s.groups.map((g) => [g.name, g.amount]));
    expect(by[personOf(a1.id)]).toBe(150);
    expect(by[personOf(other.id)]).toBe(50);
    expect(by[SHARED_NAME]).toBe(40);
    expect(by[UNKNOWN_PERSON]).toBe(10);
    expect(s.groups.at(-1)!.name).toBe(SHARED_NAME);
    expect(s.total).toBe(250);
  });
  it('waiting and cancelled orders cost nothing; a partial one counts only what came', () => {
    const r = withOrders([
      order('o1', '2026-12-02T10:00:00+07:00', [medLine([[a1.id, 20]])], { status: 'waiting' }),
      order('o2', '2026-12-02T10:00:00+07:00', [medLine([[a1.id, 20]])], { status: 'cancelled' }),
      order('o3', '2026-12-02T10:00:00+07:00', [medLine([[a1.id, 20]], { qtyReceived: 1, leftover: 'waiting' })], { status: 'partial' }),
    ]);
    expect(monthSpend(r, '2026-12').total).toBe(100);
  });
});
