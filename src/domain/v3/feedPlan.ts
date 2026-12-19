// Tube feeding plan for one day (pure: no clock, no storage, no UI).
// Each feed has three steps: suction (prepMin before), feed (feedMin), head raised (restMin).
// Rules, in order, for each feed of the day:
//  1. It starts at its usual time, or, when the first feed of the day started at another time, at the same
//     distance from that first feed as usual (8, 12, 16, 20 started at 9 -> 9, 13, 17, 21).
//  2. It never starts earlier than the usual distance after the previous feed (so a late feed pushes the rest).
//  3. On a day with an outing (leave = appointment - travel, back = backAt), a feed whose steps would touch the
//     time away is moved earlier so the head-raised hour ends when they leave, if that keeps minGap after the
//     previous feed (and is not before EARLIEST). Otherwise it waits: suction on arriving home, feed prepMin later,
//     and never sooner than minGap after the previous feed.
import { DEFAULT_FEED_SETTINGS, type FeedDay, type FeedPlan, type FeedSettings } from './schema';

export type StepKind = 'suction' | 'feed' | 'rest';

export interface FeedStep {
  key: string; // `${feedIndex}-${kind}`, used for ticks
  kind: StepKind;
  start: number; // minutes from midnight; can pass 24:00 on a late day
  end: number;
}

export type FeedNote = 'early' | 'after-home' | 'pushed';

export interface PlannedFeed {
  index: number;
  start: number;
  usual: number; // the usual start time (from settings)
  note: FeedNote | null; // why it differs from rule 1
  steps: FeedStep[];
}

export interface DayPlan {
  feeds: PlannedFeed[];
  leave: number | null;
  back: number | null;
  warnings: string[];
}

/** No feed is moved earlier than this to fit an outing (05:00). */
export const EARLIEST = 5 * 60;

export const toMin = (hhmm: string): number => {
  const [h = '0', m = '0'] = hhmm.split(':');
  return Number(h) * 60 + Number(m);
};

/** 'HH:MM'; a time past midnight is shown as the next day's clock time with "(พรุ่งนี้)". */
export const fmt = (min: number): string => {
  const day = Math.floor(min / 1440);
  const m = ((min % 1440) + 1440) % 1440;
  const t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  if (day > 0) return `${t} (พรุ่งนี้)`;
  if (day < 0) return `${t} (เมื่อวาน)`;
  return t;
};

export function feedSettings(plan: FeedPlan | undefined): FeedSettings {
  return plan?.settings ?? { ...DEFAULT_FEED_SETTINGS, times: [...DEFAULT_FEED_SETTINGS.times] };
}

export function emptyDay(): FeedDay {
  return { done: {} };
}

function stepsOf(index: number, start: number, s: FeedSettings): FeedStep[] {
  const feedEnd = start + s.feedMin;
  const steps: FeedStep[] = [];
  if (s.prepMin > 0) steps.push({ key: `${index}-suction`, kind: 'suction', start: start - s.prepMin, end: start });
  steps.push({ key: `${index}-feed`, kind: 'feed', start, end: feedEnd });
  if (s.restMin > 0) steps.push({ key: `${index}-rest`, kind: 'rest', start: feedEnd, end: feedEnd + s.restMin });
  return steps;
}

export function planDay(s: FeedSettings, day: FeedDay): DayPlan {
  const usual = [...s.times].map(toMin).sort((a, b) => a - b);
  const first = usual[0] ?? 0;
  const shift = day.firstStart === undefined ? 0 : toMin(day.firstStart) - first;
  const leave = day.outing ? toMin(day.outing.at) - day.outing.travelMin : null;
  let back = day.outing ? toMin(day.outing.backAt) : null;
  if (leave !== null && back !== null && back < leave) back += 1440; // home after midnight
  const warnings: string[] = [];
  const whole = s.prepMin + s.feedMin + s.restMin;

  const feeds: PlannedFeed[] = [];
  usual.forEach((u, i) => {
    const prev = feeds[i - 1];
    const usualGap = i === 0 ? 0 : u - (usual[i - 1] ?? u);
    let start = u + shift;
    let note: FeedNote | null = null;
    if (prev && start < prev.start + usualGap) {
      start = prev.start + usualGap;
      note = 'pushed';
    }
    // The first feed is fixed once it has started: an outing never moves it.
    const fixed = i === 0 && day.firstStart !== undefined;
    if (leave !== null && back !== null && !fixed) {
      const touches = start - s.prepMin < back && start + s.feedMin + s.restMin > leave;
      if (touches) {
        const early = leave - s.feedMin - s.restMin;
        const earliest = Math.max(EARLIEST + s.prepMin, prev ? prev.start + s.minGapMin : -Infinity);
        if (early >= earliest && early <= start) {
          start = early;
          note = 'early';
        } else {
          start = Math.max(back + s.prepMin, prev ? prev.start + s.minGapMin : -Infinity, start);
          note = 'after-home';
        }
      }
    }
    if (prev && start - prev.start < s.minGapMin) {
      warnings.push(`มื้อที่ ${i + 1} ห่างจากมื้อก่อนไม่ถึง ${s.minGapMin / 60} ชม.`);
    }
    feeds.push({ index: i, start, usual: u, note, steps: stepsOf(i, start, s) });
  });

  if (leave !== null && back !== null && back - leave < 0) warnings.push('เวลากลับถึงบ้านต้องหลังเวลาออกจากบ้าน');
  if (leave !== null && day.firstStart !== undefined) {
    const f0 = feeds[0];
    if (f0 && f0.start - s.prepMin < (back ?? 0) && f0.start + s.feedMin + s.restMin > leave) {
      warnings.push('มื้อแรกที่เริ่มแล้วยังไม่เสร็จก่อนเวลาออกจากบ้าน');
    }
  }
  const last = feeds[feeds.length - 1];
  if (last && last.start + s.feedMin + s.restMin > 1440) warnings.push('มื้อสุดท้ายจะพักหัวสูงเลยเที่ยงคืน');
  if (whole > s.minGapMin) warnings.push('เวลาดูดเสมหะ ฟีด และพักหัวสูงรวมกันนานกว่าระยะห่างขั้นต่ำ');
  return { feeds, leave, back, warnings };
}

/** The first step not ticked yet (what to do next), or null when all are done. */
export function nextStep(plan: DayPlan, done: Record<string, true>): FeedStep | null {
  for (const f of plan.feeds) for (const st of f.steps) if (!done[st.key]) return st;
  return null;
}

export const STEP_LABEL: Record<StepKind, string> = { suction: 'ดูดเสมหะ', feed: 'ฟีดอาหาร', rest: 'พักหัวสูง' };

export const NOTE_LABEL: Record<FeedNote, string> = {
  early: 'เลื่อนเร็วขึ้น ให้เสร็จก่อนออกจากบ้าน',
  'after-home': 'ฟีดหลังกลับถึงบ้าน',
  pushed: 'เลื่อนตามมื้อก่อน',
};

/** Writes one day into the plan; keeps every other day. Days older than 14 days are dropped to keep the data small. */
export function withDay(plan: FeedPlan | undefined, date: string, day: FeedDay): FeedPlan {
  const settings = feedSettings(plan);
  const cutoff = shiftDate(date, -14);
  const days: Record<string, FeedDay> = {};
  for (const [d, v] of Object.entries(plan?.days ?? {})) if (d >= cutoff && d !== date) days[d] = v;
  days[date] = day;
  return { settings, days };
}

export function withSettings(plan: FeedPlan | undefined, settings: FeedSettings): FeedPlan {
  return { settings, days: plan?.days ?? {} };
}

function shiftDate(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
