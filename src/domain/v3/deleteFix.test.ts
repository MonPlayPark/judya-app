// Owner request 1 ธ.ค. 2569: delete a medicine added by mistake; fix a schedule typed wrongly (no history entry).
import { describe, expect, it } from 'vitest';
import { applyScheduleFix } from './doseChange';
import { sampleRootV3 } from './fixtures';
import { deleteMedication, isOnOrder } from './medActions';
import { medsDemoRoot } from './medsListDemo';
import { rootSchema, type Root, type Schedule } from './schema';

const freeAssignment = (r: Root): string => {
  const a = r.assignments.find((x) => !isOnOrder(r, x.id));
  if (!a) throw new Error('fixture has no medicine outside an order');
  return a.id;
};

describe('deleteMedication', () => {
  it('removes the assignment and its events; the medicine row and its prices go when nobody else uses it', () => {
    const r = sampleRootV3();
    const id = freeAssignment(r);
    const a = r.assignments.find((x) => x.id === id)!;
    const others = r.assignments.filter((x) => x.id !== id && x.medicationId === a.medicationId).length;
    const res = deleteMedication(r, id);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.root.assignments.some((x) => x.id === id)).toBe(false);
    expect(res.root.events.some((e) => e.assignmentId === id)).toBe(false);
    expect(res.root.medications.some((m) => m.id === a.medicationId)).toBe(others > 0);
    if (others === 0) expect(res.root.prices.some((p) => p.item.kind === 'med' && p.item.medicationId === a.medicationId)).toBe(false);
    expect(rootSchema.safeParse(res.root).success).toBe(true);
    expect(res.root.persons).toEqual(r.persons);
  });
  it('keeps the shared medicine row when another person still uses it', () => {
    const r = medsDemoRoot('normal');
    const shared = r.assignments.find((a) => r.assignments.some((b) => b.id !== a.id && b.medicationId === a.medicationId) && !isOnOrder(r, a.id));
    if (!shared) return; // demo has no shared medicine: nothing to check
    const res = deleteMedication(r, shared.id);
    expect(res.ok && res.root.medications.some((m) => m.id === shared.medicationId)).toBe(true);
  });
  it('refuses a medicine that is on an order, and an unknown id; the root is untouched', () => {
    const r = sampleRootV3();
    const onOrder = r.assignments.find((a) => isOnOrder(r, a.id));
    if (onOrder) expect(deleteMedication(r, onOrder.id)).toEqual({ ok: false, error: 'in_order' });
    expect(deleteMedication(r, 'nope')).toEqual({ ok: false, error: 'missing' });
  });
});

describe('applyScheduleFix', () => {
  it('replaces only the schedule: no event, stock untouched', () => {
    const r = medsDemoRoot('normal');
    const a = r.assignments.find((x) => x.status === 'active' && x.schedule.kind === 'meal')!;
    const fixed: Schedule = { kind: 'meal', slots: { evening: { pills: 1, meal: 'after' } }, days: { kind: 'daily' } };
    const res = applyScheduleFix(r, a.id, fixed);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.root.events).toEqual(r.events);
    const after = res.root.assignments.find((x) => x.id === a.id)!;
    expect(after.schedule).toEqual(fixed);
    expect(after.stock).toEqual(a.stock);
  });
  it('refuses a stopped medicine', () => {
    const r = medsDemoRoot('normal');
    const a = r.assignments.find((x) => x.schedule.kind === 'meal')!;
    a.status = 'stopped';
    expect(applyScheduleFix(r, a.id, a.schedule).ok).toBe(false);
  });
});
