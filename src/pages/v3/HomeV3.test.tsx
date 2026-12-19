import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sampleRootV3 } from '../../domain/v3/fixtures';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('virtual:pwa-register', () => ({ registerSW: () => async () => {} }));

import { App } from '../../App';
import { ComingSoon } from '../../components/v3/ComingSoon';
import { EveningIcon, MorningIcon, NightIcon, NoonIcon } from '../../components/v3/PeriodIcons';
import { DEMO_NAMES, DEMO_TODAY, demoRoot, type DemoName } from '../../domain/v3/homeDemo';
import { rootSchema } from '../../domain/v3/schema';
import * as storage from '../../domain/v3/storage';
import { STORAGE_KEY, loadRoot, saveRoot, type KeyValueStore } from '../../domain/v3/storage';
import { HomeV3Route } from './HomeV3Page';

const go = (hash: string) =>
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });

const memoryStore = (initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } => {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => void (data[k] = v),
    removeItem: (k) => void delete data[k],
  };
};

const renderDemo = (name: DemoName) => {
  window.location.hash = `#/n?demo=${name}`;
  return render(<HomeV3Route />);
};
const today = () => DEMO_TODAY;

beforeEach(() => {
  window.location.hash = '';
});
afterEach(() => vi.restoreAllMocks());

describe('the six states render', () => {
  it.each(DEMO_NAMES)('%s', (name) => {
    renderDemo(name);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('สวัสดีค่ะ');
    expect(screen.getByRole('navigation', { name: 'เมนูหลัก' })).toBeInTheDocument();
  });
  it('normal: greeting, members, today card, shortcuts, no warning', () => {
    renderDemo('normal');
    expect(screen.getByText('วันนี้มี 7 รายการที่ต้องจัดยา')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ยาของวันนี้ (สมาชิก ก)' })).toBeInTheDocument();
    expect(screen.getByText('เช้า · 1 เม็ด · หลังอาหาร')).toBeInTheDocument();
    expect(screen.queryByText(/\+\d+ เรื่อง/)).toBeNull();
    expect(screen.queryByRole('heading', { name: 'ยาที่ต้องดูแล' })).toBeNull();
    expect(screen.getByText('พุธ 28 ต.ค. 2569')).toBeInTheDocument();
  });
  it('alert: one orange warning, +3 เรื่อง, care card with rows and the order button', () => {
    renderDemo('alert');
    expect(screen.getByText('ยาหมดอายุแล้ว 1 รายการ')).toBeInTheDocument();
    expect(screen.getByText('+3 เรื่อง')).toBeInTheDocument();
    const care = screen.getByRole('region', { name: 'ยาที่ต้องดูแล' });
    expect(within(care).getByText('เลิกใช้')).toBeInTheDocument();
    expect(within(care).getByText('7 วัน')).toBeInTheDocument();
    expect(within(care).getByText('สั่งยา').closest('a')).toHaveAttribute('href', '#/n/order');
  });
  it('empty0 (S0): start card, step 2 locked, no members card, no today card, no shortcuts', () => {
    renderDemo('empty0');
    expect(screen.getByText('มาเริ่มจัดยากันเลย')).toBeInTheDocument();
    expect(screen.getByText('เพิ่มสมาชิกคนแรก')).toBeInTheDocument();
    expect(screen.getByText('ต้องเพิ่มสมาชิกก่อน').closest('button')).toBeNull();
    expect(screen.queryByText('สมาชิกในครอบครัว')).toBeNull();
    expect(screen.queryByText(/ยาของวันนี้/)).toBeNull();
    expect(screen.queryByText('สั่งซื้อยา')).toBeNull();
  });
  it('empty1 (S1): member done, add-medicine step open (a real link), members card shown', () => {
    renderDemo('empty1');
    expect(screen.getByText('สมาชิก ก · เพิ่มแล้ว')).toBeInTheDocument();
    expect(screen.getByText('เสร็จแล้ว')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'สมาชิกในครอบครัว' })).toBeInTheDocument();
    const add = screen.getByText('เพิ่มยา').closest('a');
    expect(add).toHaveAttribute('href', '#/n/meds/new?demo=empty1');
    expect(screen.getByText('เพิ่มยา').closest('button')).toBeNull();
  });
  it('notoday: says there is no medicine today, with the member line', () => {
    renderDemo('notoday');
    expect(screen.getByText('วันนี้ไม่มียาที่ต้องจัด')).toBeInTheDocument();
    expect(screen.getByText('วันนี้ไม่มียาที่ต้องกิน')).toBeInTheDocument();
    expect(screen.getByText('สมาชิก กไม่มียาตามตารางวันนี้')).toBeInTheDocument();
  });
  it('backup: shows the banner text from backupBanner()', () => {
    renderDemo('backup');
    expect(screen.getByText('ยังไม่ได้สำรองข้อมูล')).toBeInTheDocument();
  });
});

describe('no "ตารางยา" and no dead controls', () => {
  it.each(DEMO_NAMES)('%s: no word ตารางยา, no # links, every control has a job', (name) => {
    const { container } = renderDemo(name);
    expect(container.textContent).not.toContain('ตารางยา');
    // only real links exist; nothing else is a link, so nothing can be a dead link
    // the "รายการยา" shortcut and the three nav tabs (Settings since PR 6c)
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs.slice(-4)).toEqual(['#/n', '#/n/meds', '#/n/members', '#/n/settings']); // PR 9: the Members tab is a link too
    // the other links are the "รายการยา" shortcut and (since PR 6a) the add-member links and (since PR 6b) the add-medicine link, which carry ?demo=
    // and (since PR 6c) the backup reminder, which links to the data page and carries ?demo=
    // and the feeding plan tile (#/n/feed)
    expect(hrefs.slice(0, -4).every((h) => h === `#/n/members?demo=${name}` || h === '#/n/meds' || h === '#/n/order' || h === '#/n/feed' || h === `#/n/settings/data?demo=${name}` || h === `#/n/members/new?demo=${name}` || /^#\/n\/members\/[^/]+\/summary\?demo=/.test(h ?? '') || h === `#/n/meds/new?demo=${name}` || /^#\/n\/order\?demo=[^&]+&screen=(receive&order=[^&]+|history)$/.test(h ?? ""))).toBe(true);
    for (const b of Array.from(container.querySelectorAll('button'))) {
      if (b.textContent?.includes('แชร์ให้แพทย์')) {
        expect(b).toBeEnabled(); // PR 15a: opens the member sheet
      } else if (b.hasAttribute('aria-pressed')) {
        expect(b).toBeEnabled(); // member picker or tick: a real handler (tested below)
      } else {
        expect(b).toHaveAttribute('aria-disabled', 'true'); // coming soon: faded, says "เร็ว ๆ นี้" when pressed
        expect(b.textContent).not.toContain('เร็ว ๆ นี้');
      }
    }
  });
  it('ComingSoon shows a floating "เร็ว ๆ นี้" for 3 seconds when pressed, and goes nowhere', () => {
    vi.useFakeTimers();
    try {
      render(<ComingSoon>ตัวอย่าง</ComingSoon>);
      const b = screen.getByRole('button');
      expect(b).toHaveAttribute('aria-disabled', 'true');
      expect(b).not.toHaveAttribute('href');
      expect(b).not.toHaveTextContent('เร็ว ๆ นี้'); // the word is not written inside the button any more
      expect(screen.queryByRole('status')).toBeNull();
      fireEvent.click(b);
      expect(screen.getByRole('status')).toHaveTextContent('เร็ว ๆ นี้');
      act(() => void vi.advanceTimersByTime(2900));
      expect(screen.getByRole('status')).toBeInTheDocument();
      act(() => void vi.advanceTimersByTime(200));
      expect(screen.queryByRole('status')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
  it('the "สั่งซื้อยา" tile is a real link to the order page, no badge and no coming-soon button', () => {
    const { container } = renderDemo('normal');
    const tile = container.querySelector('main a[href="#/n/order"]');
    expect(tile).not.toBeNull();
    expect(tile).toHaveAttribute('href', '#/n/order');
    expect(tile).toHaveTextContent('สั่งซื้อยาเปรียบเทียบราคา');
    expect(tile).not.toHaveTextContent('เร็ว ๆ นี้');
    expect(screen.queryByRole('button', { name: /สั่งซื้อยา/ })).toBeNull();
  });
  it('the "สั่งยา" button in the care card is a real link to the order page', () => {
    renderDemo('alert');
    const care = screen.getByRole('region', { name: 'ยาที่ต้องดูแล' });
    const link = within(care).getByRole('link', { name: /สั่งยา/ });
    expect(link).toHaveAttribute('href', '#/n/order');
    expect(link).not.toHaveTextContent('เร็ว ๆ นี้');
    expect(within(care).queryByRole('button')).toBeNull();
  });
  it('the "รายการยา" shortcut is a real link without a badge', () => {
    const { container } = renderDemo('normal');
    const tile = container.querySelector('main a[href="#/n/meds"]');
    expect(tile).not.toBeNull();
    expect(tile).toHaveTextContent('รายการยาดูและจัดการยา');
    expect(tile).not.toHaveTextContent('เร็ว ๆ นี้');
    expect(screen.getByRole('link', { name: 'ตั้งค่า' })).toHaveAttribute('href', '#/n/settings'); // PR 14: the Settings tab opens the list of groups
    expect(screen.getByRole('link', { name: 'สมาชิก' })).toHaveAttribute('href', '#/n/members'); // PR 9: the Members tab is a real link
    expect(screen.getByText('แชร์ให้แพทย์').closest('[aria-disabled="true"]')).toBeNull(); // PR 15a: a real tile now
    expect(screen.getByText('หน้าหลัก').closest('[aria-current="page"]')).not.toBeNull();
  });
});

describe('add-member buttons are real links (PR 6a)', () => {
  it('S0 start card: "เพิ่มสมาชิก" goes to the add-member page and carries ?demo=', () => {
    renderDemo('empty0');
    const link = screen.getByText('เพิ่มสมาชิก').closest('a');
    expect(link).toHaveAttribute('href', '#/n/members/new?demo=empty0');
    expect(link?.closest('button')).toBeNull();
  });
  it('members card: the "+" cell is a link too', () => {
    renderDemo('normal');
    const link = screen.getByText('เพิ่มสมาชิก').closest('a');
    expect(link).toHaveAttribute('href', '#/n/members/new?demo=normal');
  });
  it('real data: the link has no ?demo=', () => {
    window.location.hash = '#/n';
    render(<HomeV3Route store={memoryStore()} />);
    expect(screen.getByText('เพิ่มสมาชิก').closest('a')).toHaveAttribute('href', '#/n/members/new');
  });
  it('the "จัดการ" link of the members card opens the members list (PR 9)', () => {
    renderDemo('normal');
    expect(screen.getByRole('link', { name: 'จัดการ' })).toHaveAttribute('href', '#/n/members?demo=normal');
  });
});

describe('demo mode touches no storage', () => {
  it('no localStorage call of any kind, no loadRoot / saveRoot, ticks change in memory', () => {
    const calls = (['getItem', 'setItem', 'removeItem', 'clear', 'key'] as const).map((m) => vi.spyOn(Storage.prototype, m));
    const save = vi.spyOn(storage, 'saveRoot');
    const load = vi.spyOn(storage, 'loadRoot');
    renderDemo('normal');
    expect(screen.getByText('โหมดตัวอย่าง ไม่บันทึกข้อมูล')).toBeInTheDocument();
    const pending = screen.getByRole('button', { name: /รอจัด/ });
    fireEvent.click(pending);
    expect(screen.getByText('วันนี้มี 6 รายการที่ต้องจัดยา')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /สมาชิก ข/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /รอจัด/ })[0]!);
    for (const c of calls) expect(c).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });
  it('the demo badge is only in demo mode', () => {
    window.location.hash = '#/n';
    render(<HomeV3Route store={memoryStore()} getToday={today} />);
    expect(screen.queryByText(/โหมดตัวอย่าง/)).toBeNull();
  });
  it('picking a member switches the card', () => {
    renderDemo('normal');
    fireEvent.click(screen.getByRole('button', { name: /สมาชิก ง/ }));
    expect(screen.getByRole('heading', { name: 'ยาของวันนี้ (สมาชิก ง)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /สมาชิก ง/ })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('real data (judya.v3)', () => {
  const live = (store: KeyValueStore | null) => {
    window.location.hash = '#/n';
    return render(<HomeV3Route store={store} getToday={today} />);
  };

  it('a new user gets S0 and nothing is written', () => {
    const store = memoryStore();
    live(store);
    expect(screen.getByText('เพิ่มสมาชิกคนแรก')).toBeInTheDocument();
    expect(screen.getByText('มาเริ่มจัดยากันเลย')).toBeInTheDocument();
    expect(store.data).toEqual({});
  });
  it('ticking writes prepLog and a fresh load still has it; unticking removes it', () => {
    const store = memoryStore();
    expect(saveRoot(demoRoot('normal'), store)).toEqual({ ok: true });
    const { unmount } = live(store);
    const evening = screen.getByRole('button', { name: /เย็น.*รอจัด/ });
    fireEvent.click(evening);
    expect(screen.getByRole('button', { name: /เย็น.*จัดแล้ว/ })).toHaveAttribute('aria-pressed', 'true');
    const saved = loadRoot(store);
    expect(saved.status === 'ok' && saved.root.prepLog[DEMO_TODAY]).toEqual({ 'a1:morning': true, 'a1:evening': true });
    expect(saved.status === 'ok' && rootSchema.safeParse(saved.root).success).toBe(true);
    unmount();
    live(store); // "reload"
    expect(screen.getByRole('button', { name: /เย็น.*จัดแล้ว/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /เย็น.*จัดแล้ว/ }));
    const after = loadRoot(store);
    expect(after.status === 'ok' && after.root.prepLog[DEMO_TODAY]).toEqual({ 'a1:morning': true });
  });
  it('a failed save is told in readable Thai and the tick is not shown', () => {
    const store = memoryStore();
    saveRoot(demoRoot('normal'), store);
    live(store);
    store.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
    fireEvent.click(screen.getByRole('button', { name: /เย็น.*รอจัด/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('บันทึกไม่ได้ ข้อมูลเดิมยังอยู่ พื้นที่เก็บข้อมูลในเครื่องเต็ม');
    expect(screen.getByRole('button', { name: /เย็น.*รอจัด/ })).toHaveAttribute('aria-pressed', 'false');
  });
  it('data that cannot be read is reported and left alone', () => {
    const store = memoryStore({ [STORAGE_KEY]: '{not json' });
    live(store);
    expect(screen.getByRole('alert')).toHaveTextContent('อ่านข้อมูลที่เก็บไว้ไม่ได้');
    expect(store.data[STORAGE_KEY]).toBe('{not json');
  });
  it('blocked storage is reported', () => {
    live(null);
    expect(screen.getByRole('alert')).toHaveTextContent('เบราว์เซอร์ไม่ให้เก็บข้อมูล');
  });
});

describe('route #/n in the app', () => {
  it('opens the v3 home and never reads the v2 key', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem');
    go('#/n?demo=alert');
    render(<App />);
    expect(screen.getByText('ยาหมดอายุแล้ว 1 รายการ')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
  });
  it.each(['', '#/', '#/n'])('opens the v3 home at "%s" (the empty app) and never reads the v2 key', (hash) => {
    const get = vi.spyOn(Storage.prototype, 'getItem');
    go(hash);
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('สวัสดีค่ะ');
    expect(get).not.toHaveBeenCalledWith('old.app');
    expect(get).not.toHaveBeenCalledWith('old.app.prev');
  });
});

const homeCss = readFileSync(resolve(process.cwd(), 'src/pages/v3/HomeV3.module.css'), 'utf8');

describe('period icons follow the locked board (canvas v87)', () => {
  const svgOf = (el: JSX.Element) => render(el).container.querySelector('svg') as SVGSVGElement;
  it('morning: sun behind a cloud, blue', () => {
    const svg = svgOf(<MorningIcon />);
    expect(svg).toHaveAttribute('stroke', '#1A6FD6');
    expect(svg.querySelector('path[fill="#CFE4FF"]')).not.toBeNull();
  });
  it('noon: full sun, yellow', () => {
    const svg = svgOf(<NoonIcon />);
    expect(svg).toHaveAttribute('stroke', '#F29900');
    expect(svg.querySelector('circle[fill="#FBBC05"]')).not.toBeNull();
  });
  it('evening: setting sun, orange-red', () => {
    const svg = svgOf(<EveningIcon />);
    expect(svg).toHaveAttribute('stroke', '#D9480F');
    expect(svg.querySelector('path[fill="#FF9F43"]')).not.toBeNull();
  });
  it('night: solid navy moon, no stroke', () => {
    const svg = svgOf(<NightIcon />);
    expect(svg.querySelector('path')).toHaveAttribute('fill', '#013073');
    expect(svg).not.toHaveAttribute('stroke');
  });
  it('all four are decorative 28px icons', () => {
    for (const C of [MorningIcon, NoonIcon, EveningIcon, NightIcon]) {
      const svg = svgOf(<C />);
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('width', '28');
    }
  });
  it('each dose row shows its own period icon, in the board colours', () => {
    const { container } = renderDemo('normal');
    const strokes = new Set([...container.querySelectorAll('section[aria-labelledby="today-h"] svg[width="28"][stroke]')].map((s) => s.getAttribute('stroke')));
    expect(strokes.size).toBeGreaterThan(1);
    for (const s of strokes) expect(['#1A6FD6', '#F29900', '#D9480F']).toContain(s);
  });
  it('no warning colour or period colour class is tied to the dose rows any more', () => {
    const css = homeCss;
    expect(css).not.toMatch(/\.(morning|noon|evening|bedtime)\b/);
    const rowIcon = css.match(/\.rowIcon\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rowIcon).not.toMatch(/color/);
    const { container } = renderDemo('alert');
    for (const el of container.querySelectorAll('section[aria-labelledby="today-h"] *')) {
      expect(el.className.toString()).not.toMatch(/warning/);
    }
  });
  it('the greeting uses the navy token', () => {
    expect(homeCss).toMatch(/\.greeting\s*\{[^}]*color:\s*var\(--color-navy\)/);
  });
});

describe('share-to-doctor tile (PR 15a, owner decision d6)', () => {
  it('several members: the tile opens the sheet "สรุปยาของใคร" with each member; a member opens that summary', () => {
    renderDemo('normal');
    fireEvent.click(screen.getByText('แชร์ให้แพทย์').closest('button') as HTMLElement);
    const dialog = screen.getByRole('dialog', { name: 'สรุปยาของใคร' });
    const links = within(dialog).getAllByRole('link');
    expect(links.length).toBeGreaterThan(1);
    expect(links[0]).toHaveAttribute('href', expect.stringMatching(/^#\/n\/members\/[^/]+\/summary\?demo=normal$/));
    expect(dialog).toHaveTextContent(/ยา \d+ รายการ/);
  });
  it('?sheet=doctor opens the sheet', () => {
    window.location.hash = '#/n?demo=normal&sheet=doctor';
    render(<HomeV3Route />);
    expect(screen.getByRole('dialog', { name: 'สรุปยาของใคร' })).toBeInTheDocument();
  });
  it('exactly one member: the tile links straight to that summary', () => {
    const r = sampleRootV3();
    const keep = 'p1';
    r.persons = r.persons.filter((p) => p.id === keep);
    r.assignments = r.assignments.filter((a) => a.personId === keep);
    r.events = r.events.filter((e) => r.assignments.some((a) => a.id === e.assignmentId));
    r.orders = [];
    r.prices = [];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(r));
    window.location.hash = '#/n';
    render(<HomeV3Route getToday={() => '2026-10-28'} />);
    expect(screen.getByText('แชร์ให้แพทย์').closest('a')).toHaveAttribute('href', '#/n/members/p1/summary');
    window.localStorage.clear();
  });
});
