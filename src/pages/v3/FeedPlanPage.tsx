// Tube feeding plan (route #/n/feed): suction, feed and head-raised times for today, worked out again when the first
// feed starts at another time or when there is an outing. Rules: src/domain/v3/feedPlan.ts. Reads and writes `judya.v3`
// through v3/storage.ts only (field `feedPlan`). No reminders: the page only plans and ticks.
import { useMemo, useState } from 'react';
import { BackIcon, CheckCircleIcon, WarningIcon } from '../../components/icons';
import { V3Nav } from '../../components/v3/V3Nav';
import { thaiDateLabel } from '../../domain/v3/home';
import {
  NOTE_LABEL,
  STEP_LABEL,
  emptyDay,
  feedSettings,
  fmt,
  nextStep,
  planDay,
  toMin,
  withDay,
  withSettings,
  type DayPlan,
} from '../../domain/v3/feedPlan';
import type { FeedDay, FeedSettings, Root } from '../../domain/v3/schema';
import { loadRoot, saveRoot } from '../../domain/v3/storage';
import { openRoot, saveErrorText, useBangkokToday, type HomePageProps, type Loaded } from './HomeV3Page';
import { ProblemV3 } from './ProblemV3';
import styles from './FeedPlan.module.css';

/** The clock time in Thailand now, 'HH:MM'. */
export function bangkokNow(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
}

export function FeedPlanRoute({ getToday, store }: HomePageProps) {
  const today = useBangkokToday(getToday);
  const [loaded] = useState<Loaded>(() => openRoot(store === undefined ? loadRoot() : loadRoot(store)));
  const [root, setRoot] = useState<Root | null>(loaded.kind === 'ok' ? loaded.root : null);
  const [error, setError] = useState<string | null>(null);

  if (loaded.kind === 'problem') return <ProblemV3 loaded={loaded} {...(store === undefined ? {} : { store })} />;
  if (!root) return null;

  const save = (next: Root): void => {
    const result = store === undefined ? saveRoot(next) : saveRoot(next, store);
    if (result.ok) {
      setRoot(next);
      setError(null);
    } else setError(saveErrorText(result));
  };
  const day = root.feedPlan?.days[today] ?? emptyDay();
  return (
    <FeedPlanView
      today={today}
      settings={feedSettings(root.feedPlan)}
      day={day}
      error={error}
      onDay={(d) => save({ ...root, feedPlan: withDay(root.feedPlan, today, d) })}
      onSettings={(s) => save({ ...root, feedPlan: withSettings(root.feedPlan, s) })}
    />
  );
}

export interface FeedPlanViewProps {
  today: string;
  settings: FeedSettings;
  day: FeedDay;
  error: string | null;
  onDay: (day: FeedDay) => void;
  onSettings: (settings: FeedSettings) => void;
}

export function FeedPlanView({ today, settings, day, error, onDay, onSettings }: FeedPlanViewProps) {
  const plan = useMemo(() => planDay(settings, day), [settings, day]);
  const next = nextStep(plan, day.done);
  const toggle = (key: string): void => {
    const done = { ...day.done };
    if (done[key]) delete done[key];
    else done[key] = true;
    onDay({ ...day, done });
  };
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <button type="button" className={styles.back} aria-label="กลับหน้าหลัก" onClick={() => (window.location.hash = '#/n')}>
          <BackIcon />
        </button>
        <h1 className={styles.title}>ตารางฟีดอาหาร</h1>
      </header>
      <main className={styles.body}>
        <p className={styles.date}>{thaiDateLabel(today)}</p>
        {error && (
          <p className={styles.error} role="alert">
            <WarningIcon />
            {error}
          </p>
        )}
        <section className={styles.card} aria-label="ขั้นต่อไป">
          {next ? (
            <>
              <p className={styles.nextLabel}>ขั้นต่อไป</p>
              <p className={styles.nextText}>
                {STEP_LABEL[next.kind]} {fmt(next.start)}
              </p>
              <button type="button" className={styles.primary} onClick={() => toggle(next.key)}>
                ทำแล้ว
              </button>
            </>
          ) : (
            <p className={styles.allDone}>
              <CheckCircleIcon />
              ครบทุกมื้อของวันนี้แล้ว
            </p>
          )}
        </section>
        <FirstFeedCard day={day} usual={settings.times[0] ?? '08:00'} onDay={onDay} />
        <OutingCard day={day} onDay={onDay} />
        {plan.warnings.map((w) => (
          <p key={w} className={styles.warn}>
            <WarningIcon />
            {w}
          </p>
        ))}
        <Timeline plan={plan} done={day.done} onToggle={toggle} />
        <SettingsCard settings={settings} onSettings={onSettings} />
      </main>
      <V3Nav current="home" />
    </div>
  );
}

function FirstFeedCard({ day, usual, onDay }: { day: FeedDay; usual: string; onDay: (d: FeedDay) => void }) {
  const [time, setTime] = useState(day.firstStart ?? usual);
  const { firstStart: _drop, ...rest } = day;
  return (
    <section className={styles.card} aria-labelledby="feed-first">
      <h2 id="feed-first" className={styles.cardTitle}>
        มื้อแรกวันนี้
      </h2>
      <p className={styles.text}>{day.firstStart ? `เริ่มมื้อแรก ${day.firstStart} มื้อต่อไปนับจากเวลานี้` : `ยังใช้เวลาปกติ ${usual}`}</p>
      <div className={styles.row}>
        <label className={styles.field}>
          <span>เวลาเริ่มฟีด</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <button type="button" className={styles.secondary} disabled={!time} onClick={() => onDay({ ...day, firstStart: time })}>
          ใช้เวลานี้
        </button>
      </div>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.secondary}
          onClick={() => {
            const now = bangkokNow();
            setTime(now);
            onDay({ ...day, firstStart: now });
          }}
        >
          เริ่มมื้อแรกตอนนี้
        </button>
        {day.firstStart && (
          <button type="button" className={styles.plain} onClick={() => onDay(rest)}>
            กลับไปใช้เวลาปกติ
          </button>
        )}
      </div>
    </section>
  );
}

function OutingCard({ day, onDay }: { day: FeedDay; onDay: (d: FeedDay) => void }) {
  const [at, setAt] = useState(day.outing?.at ?? '10:00');
  const [travel, setTravel] = useState(String(day.outing?.travelMin ?? 30));
  const [backAt, setBackAt] = useState(day.outing?.backAt ?? '12:30');
  const travelMin = Number(travel);
  const valid = at !== '' && backAt !== '' && Number.isInteger(travelMin) && travelMin >= 0 && travelMin <= 300;
  const { outing: _drop, ...rest } = day;
  return (
    <section className={styles.card} aria-labelledby="feed-outing">
      <h2 id="feed-outing" className={styles.cardTitle}>
        นัดออกนอกบ้านวันนี้
      </h2>
      <p className={styles.text}>
        {day.outing
          ? `นัด ${day.outing.at} ออกจากบ้าน ${fmt(toMin(day.outing.at) - day.outing.travelMin)} กลับถึงบ้าน ${day.outing.backAt}`
          : 'ใส่เวลานัด แล้วแอพจะจัดให้ฟีดและพักหัวสูงเสร็จก่อนออกจากบ้าน'}
      </p>
      <div className={styles.grid}>
        <label className={styles.field}>
          <span>เวลานัด</span>
          <input type="time" value={at} onChange={(e) => setAt(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span>เดินทาง (นาที)</span>
          <input type="number" inputMode="numeric" min={0} max={300} value={travel} onChange={(e) => setTravel(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span>กลับถึงบ้าน</span>
          <input type="time" value={backAt} onChange={(e) => setBackAt(e.target.value)} />
        </label>
      </div>
      <div className={styles.row}>
        <button type="button" className={styles.secondary} disabled={!valid} onClick={() => onDay({ ...day, outing: { at, travelMin, backAt } })}>
          {day.outing ? 'ใช้เวลาใหม่' : 'จัดตารางตามนัด'}
        </button>
        {day.outing && (
          <button type="button" className={styles.plain} onClick={() => onDay(rest)}>
            ยกเลิกนัด
          </button>
        )}
      </div>
    </section>
  );
}

function Timeline({ plan, done, onToggle }: { plan: DayPlan; done: Record<string, true>; onToggle: (key: string) => void }) {
  return (
    <section className={styles.card} aria-labelledby="feed-day">
      <h2 id="feed-day" className={styles.cardTitle}>
        ตารางทั้งวัน
      </h2>
      {plan.leave !== null && <p className={styles.outLine}>ออกจากบ้าน {fmt(plan.leave)} · กลับถึงบ้าน {fmt(plan.back ?? 0)}</p>}
      {plan.feeds.map((f) => (
        <div key={f.index} className={styles.feed}>
          <p className={styles.feedTitle}>
            มื้อที่ {f.index + 1} · ฟีด {fmt(f.start)}
            {f.note && <span className={styles.note}>{NOTE_LABEL[f.note]}</span>}
          </p>
          {f.steps.map((s) => (
            <label key={s.key} className={styles.step}>
              <input type="checkbox" checked={Boolean(done[s.key])} onChange={() => onToggle(s.key)} />
              <span className={done[s.key] ? styles.stepDone : undefined}>
                {STEP_LABEL[s.kind]} {fmt(s.start)} ถึง {fmt(s.end)}
                {done[s.key] ? ' (ทำแล้ว)' : ''}
              </span>
            </label>
          ))}
        </div>
      ))}
    </section>
  );
}

function SettingsCard({ settings, onSettings }: { settings: FeedSettings; onSettings: (s: FeedSettings) => void }) {
  const [times, setTimes] = useState(settings.times.join(' '));
  const [prep, setPrep] = useState(String(settings.prepMin));
  const [feed, setFeed] = useState(String(settings.feedMin));
  const [rest, setRest] = useState(String(settings.restMin));
  const [gap, setGap] = useState(String(settings.minGapMin / 60));
  const list = times.split(/[\s,]+/).filter(Boolean);
  const okTimes = list.length >= 1 && list.length <= 8 && list.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t));
  const n = (v: string, min: number, max: number): number | null => {
    const x = Number(v);
    return Number.isInteger(x) && x >= min && x <= max ? x : null;
  };
  const p = n(prep, 0, 120);
  const fd = n(feed, 5, 240);
  const r = n(rest, 0, 240);
  const g = Number(gap) * 60;
  const okGap = Number.isInteger(g) && g >= 60 && g <= 720;
  const valid = okTimes && p !== null && fd !== null && r !== null && okGap;
  return (
    <details className={styles.card}>
      <summary className={styles.summary}>ตั้งค่าเวลาปกติ</summary>
      <label className={styles.field}>
        <span>เวลาฟีดปกติ (คั่นด้วยเว้นวรรค)</span>
        <input type="text" value={times} onChange={(e) => setTimes(e.target.value)} />
      </label>
      <div className={styles.grid}>
        <label className={styles.field}>
          <span>ดูดเสมหะก่อน (นาที)</span>
          <input type="number" inputMode="numeric" value={prep} onChange={(e) => setPrep(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span>ฟีดนาน (นาที)</span>
          <input type="number" inputMode="numeric" value={feed} onChange={(e) => setFeed(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span>พักหัวสูง (นาที)</span>
          <input type="number" inputMode="numeric" value={rest} onChange={(e) => setRest(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span>ห่างกันอย่างน้อย (ชม.)</span>
          <input type="number" inputMode="decimal" step={0.5} value={gap} onChange={(e) => setGap(e.target.value)} />
        </label>
      </div>
      {!valid && <p className={styles.text}>ตรวจเวลาอีกครั้ง เช่น 08:00 12:00 16:00 20:00</p>}
      <button
        type="button"
        className={styles.secondary}
        disabled={!valid}
        onClick={() => {
          if (p === null || fd === null || r === null) return;
          onSettings({ times: [...list].sort(), prepMin: p, feedMin: fd, restMin: r, minGapMin: g });
        }}
      >
        บันทึกเวลาปกติ
      </button>
    </details>
  );
}
