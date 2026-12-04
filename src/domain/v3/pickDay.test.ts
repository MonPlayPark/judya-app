import { describe, expect, it } from 'vitest';
import { isoOfDay, pickDayProblem, PICK_DAY_LIMIT } from './pickDay';

const TODAY = '2026-12-04';
describe('pickDay', () => {
  it('empty and past days are fine; future and too old are not', () => {
    expect(pickDayProblem('', TODAY)).toBeNull();
    expect(pickDayProblem('2026-12-02', TODAY)).toBeNull();
    expect(pickDayProblem('2026-12-05', TODAY)).toBe('เลือกวันในอนาคตไม่ได้');
    expect(pickDayProblem('2026-01-01', TODAY)).toBe(`ย้อนหลังได้ไม่เกิน ${PICK_DAY_LIMIT} วัน`);
  });
  it('time stamp: now for today, noon Bangkok for an earlier day', () => {
    expect(isoOfDay('', TODAY, 'NOW')).toBe('NOW');
    expect(isoOfDay(TODAY, TODAY, 'NOW')).toBe('NOW');
    expect(isoOfDay('2026-12-02', TODAY, 'NOW')).toBe('2026-12-02T12:00:00+07:00');
  });
});
