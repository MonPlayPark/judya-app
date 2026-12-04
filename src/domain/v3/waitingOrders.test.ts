import { describe, expect, it } from 'vitest';
import { buildHome } from './home';
import { DEMO_TODAY } from './homeDemo';
import { orderDemoRoot, withDemoWaitingOrder } from './orderDemo';
import { waitingOrders } from './orderHistory';

describe('orders waiting for medicine (owner fix 4 ธ.ค. 2569)', () => {
  it('none: Home shows no waiting card', () => {
    const root = orderDemoRoot('normal');
    expect(waitingOrders(root)).toEqual([]);
    expect(buildHome(root, DEMO_TODAY).waiting).toEqual({ count: 0, firstOrderId: null });
  });
  it('a waiting order: counted, and Home knows which one to open', () => {
    const root = withDemoWaitingOrder(orderDemoRoot('normal'));
    const list = waitingOrders(root);
    expect(list.length).toBe(1);
    expect(buildHome(root, DEMO_TODAY).waiting).toEqual({ count: 1, firstOrderId: list[0]!.id });
  });
  it('received and cancelled orders are not waiting', () => {
    const root = withDemoWaitingOrder(orderDemoRoot('normal'));
    const done = { ...root, orders: root.orders.map((o) => ({ ...o, status: 'received' as const })) };
    expect(waitingOrders(done)).toEqual([]);
  });
});

describe('waitingOrderFor (the badge link and the refill note)', () => {
  it('finds the open order of a medicine on it, and nothing once it is received', async () => {
    const { waitingOrderFor } = await import('./orderLines');
    const root = withDemoWaitingOrder(orderDemoRoot('normal'));
    const o = waitingOrders(root)[0]!;
    const line = o.lines.find((l) => l.source.kind === 'med')!;
    const key = line.source.kind === 'med' ? { kind: 'med' as const, medicationId: line.source.medicationId } : null;
    expect(waitingOrderFor(root, key!)?.id).toBe(o.id);
    const done = { ...root, orders: root.orders.map((x) => ({ ...x, status: 'received' as const })) };
    expect(waitingOrderFor(done, key!)).toBeUndefined();
  });
});
