// Money spent on medicine per month, and for whom (owner request 4 ธ.ค. 2569). Pure: no clock, no UI.
// Rules:
// - Only what came: qtyReceived x unitPrice of orders `received` / `partial` (waiting and cancelled orders cost nothing yet).
// - The month is the order's day (Bangkok time).
// - A medicine line is split between its people by their share (`shares[].qty`). A share whose person is gone is "ไม่ทราบผู้ใช้".
// - House items and typed medicines are "ยาใช้ร่วมกันและอื่น ๆ". The shipping fee (when the order counted it) is its own row.
// - A received line with no price is not added; `unpriced` counts them so the screen can say the total is short.
import { orderLineName, bangkokDay } from './orderHistory';
import type { Order, Root } from './schema';

const FULL_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
export const SHARED_NAME = 'ยาใช้ร่วมกันและอื่น ๆ';
export const UNKNOWN_PERSON = 'ไม่ทราบผู้ใช้';

/** 'YYYY-MM' */
export type Month = string;
export interface SpendItem { name: string; amount: number }
export interface SpendGroup { key: string; name: string; amount: number; items: SpendItem[] }
export interface MonthSpend {
  month: Month;
  total: number;
  groups: SpendGroup[]; // people first (largest first), then the shared group
  shipping: number;
  orders: number;
  unpriced: number;
}

const money = (n: number): number => Math.round(n * 100) / 100;
const counts = (o: Order): boolean => o.status === 'received' || o.status === 'partial';
const monthOf = (o: Order): Month | null => bangkokDay(o.createdAt)?.slice(0, 7) ?? null;

/** '2026-12' -> 'ธันวาคม 2569' */
export function monthLabel(month: Month): string {
  const [y, m] = month.split('-').map(Number);
  return `${FULL_MONTHS[(m ?? 1) - 1] ?? ''} ${(y ?? 0) + 543}`;
}

/** Months that have at least one counted order, newest first. */
export function spendMonths(root: Pick<Root, 'orders'>): Month[] {
  const set = new Set<Month>();
  for (const o of root.orders) {
    const m = counts(o) ? monthOf(o) : null;
    if (m) set.add(m);
  }
  return [...set].sort().reverse();
}

export function monthSpend(root: Root, month: Month): MonthSpend {
  const groups = new Map<string, SpendGroup>();
  const add = (key: string, name: string, item: string, amount: number): void => {
    if (amount <= 0) return;
    const g = groups.get(key) ?? { key, name, amount: 0, items: [] };
    g.amount += amount;
    const it = g.items.find((x) => x.name === item);
    if (it) it.amount += amount;
    else g.items.push({ name: item, amount });
    groups.set(key, g);
  };
  let shipping = 0;
  let orders = 0;
  let unpriced = 0;

  for (const o of root.orders) {
    if (!counts(o) || monthOf(o) !== month) continue;
    orders += 1;
    if (o.includeShipping && o.shippingFee) shipping += o.shippingFee;
    for (const l of o.lines) {
      if (l.qtyReceived <= 0) continue;
      if (l.unitPrice === undefined) {
        unpriced += 1;
        continue;
      }
      const cost = l.unitPrice * l.qtyReceived;
      const name = orderLineName(root, l);
      if (l.source.kind !== 'med') {
        add('shared', SHARED_NAME, name, cost);
        continue;
      }
      const all = l.source.shares.reduce((s, x) => s + x.qty, 0);
      for (const sh of l.source.shares) {
        const a = root.assignments.find((x) => x.id === sh.assignmentId);
        const p = a ? root.persons.find((x) => x.id === a.personId) : undefined;
        add(p ? `p:${p.id}` : 'unknown', p ? p.name : UNKNOWN_PERSON, name, all > 0 ? (cost * sh.qty) / all : 0);
      }
    }
  }

  const list = [...groups.values()].map((g) => ({ ...g, amount: money(g.amount), items: g.items.map((i) => ({ ...i, amount: money(i.amount) })).sort((a, b) => b.amount - a.amount) }));
  const people = list.filter((g) => g.key !== 'shared').sort((a, b) => b.amount - a.amount);
  const shared = list.filter((g) => g.key === 'shared');
  const ordered = [...people, ...shared];
  const total = money(ordered.reduce((s, g) => s + g.amount, 0) + shipping);
  return { month, total, groups: ordered, shipping: money(shipping), orders, unpriced };
}
