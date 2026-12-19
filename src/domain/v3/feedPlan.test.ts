import { describe, expect, it } from 'vitest';
import { DEFAULT_FEED_SETTINGS, rootSchema, emptyRoot, type FeedSettings } from './schema';
import { fmt, nextStep, planDay, toMin, withDay } from './feedPlan';

const S: FeedSettings = { ...DEFAULT_FEED_SETTINGS, times: [...DEFAULT_FEED_SETTINGS.times] };
const starts = (p: ReturnType<typeof planDay>): string[] => p.feeds.map((f) => fmt(f.start));

describe('planDay', () => {
  it('normal day: 08 12 16 20, suction 30 min before, head raised 1 h after the 1 h feed', () => {
    const p = planDay(S, { done: {} });
    expect(starts(p)).toEqual(['08:00', '12:00', '16:00', '20:00']);
    expect(p.feeds[0]?.steps.map((s) => `${s.kind} ${fmt(s.start)}-${fmt(s.end)}`)).toEqual([
      'suction 07:30-08:00',
      'feed 08:00-09:00',
      'rest 09:00-10:00',
    ]);
    expect(p.warnings).toEqual([]);
  });

  it('first feed started late or early: the rest keep the usual 4 h gaps', () => {
    expect(starts(planDay(S, { firstStart: '09:00', done: {} }))).toEqual(['09:00', '13:00', '17:00', '21:00']);
    expect(starts(planDay(S, { firstStart: '07:00', done: {} }))).toEqual(['07:00', '11:00', '15:00', '19:00']);
  });

  it('a very late start warns that the last head-raised hour passes midnight', () => {
    const p = planDay(S, { firstStart: '10:30', done: {} });
    expect(starts(p)).toEqual(['10:30', '14:30', '18:30', '22:30']);
    expect(p.warnings).toContain('มื้อสุดท้ายจะพักหัวสูงเลยเที่ยงคืน');
  });

  it('doctor at 10:00, 30 min travel, home 12:30: feed 07:30 (suction 07:00), then 13:00, 17:00, 21:00', () => {
    const p = planDay(S, { outing: { at: '10:00', travelMin: 30, backAt: '12:30' }, done: {} });
    expect(fmt(p.leave ?? 0)).toBe('09:30');
    expect(starts(p)).toEqual(['07:30', '13:00', '17:00', '21:00']);
    expect(p.feeds.map((f) => f.note)).toEqual(['early', 'after-home', 'pushed', 'pushed']);
    expect(fmt(p.feeds[0]?.steps[0]?.start ?? 0)).toBe('07:00');
    expect(p.warnings).toEqual([]);
  });

  it('an afternoon outing moves the noon feed earlier only if it stays 4 h after breakfast, else after home', () => {
    // leave 13:30: noon feed would need to start 11:30 = 08:00 + 3.5 h -> too close, so it waits until home
    const p = planDay(S, { outing: { at: '14:00', travelMin: 30, backAt: '16:00' }, done: {} });
    expect(starts(p)).toEqual(['08:00', '16:30', '20:30', '24:30'].map((t) => fmt(toMin(t))));
    expect(p.feeds[1]?.note).toBe('after-home');
  });

  it('an outing never moves a first feed that already started; it warns instead', () => {
    const p = planDay(S, { firstStart: '08:30', outing: { at: '10:00', travelMin: 30, backAt: '12:00' }, done: {} });
    expect(fmt(p.feeds[0]?.start ?? 0)).toBe('08:30');
    expect(p.warnings).toContain('มื้อแรกที่เริ่มแล้วยังไม่เสร็จก่อนเวลาออกจากบ้าน');
  });
});

describe('nextStep and storage', () => {
  it('next step is the first one not ticked', () => {
    const p = planDay(S, { done: {} });
    expect(nextStep(p, { '0-suction': true })?.key).toBe('0-feed');
  });

  it('withDay keeps 14 days and the root still validates with or without a feed plan', () => {
    const plan = withDay(withDay(undefined, '2026-12-01', { done: {} }), '2026-12-19', { firstStart: '09:00', done: { '0-suction': true } });
    expect(Object.keys(plan.days)).toEqual(['2026-12-19']);
    const root = emptyRoot('2026-12-19T08:00:00+07:00');
    expect(rootSchema.safeParse(root).success).toBe(true);
    expect(rootSchema.safeParse({ ...root, feedPlan: plan }).success).toBe(true);
  });
});
