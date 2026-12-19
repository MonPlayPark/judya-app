import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_FEED_SETTINGS, type FeedDay } from '../../domain/v3/schema';
import { FeedPlanView, bangkokNow } from './FeedPlanPage';

const settings = { ...DEFAULT_FEED_SETTINGS, times: [...DEFAULT_FEED_SETTINGS.times] };
const view = (day: FeedDay, onDay = vi.fn()) =>
  render(<FeedPlanView today="2026-12-19" settings={settings} day={day} error={null} onDay={onDay} onSettings={vi.fn()} />);

describe('FeedPlanView', () => {
  it('shows the next step and ticks it', () => {
    const onDay = vi.fn();
    view({ done: {} }, onDay);
    expect(screen.getByText('ดูดเสมหะ 07:30')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ทำแล้ว' }));
    expect(onDay).toHaveBeenCalledWith({ done: { '0-suction': true } });
  });

  it('an outing day lists the moved feeds with the reason in words', () => {
    view({ outing: { at: '10:00', travelMin: 30, backAt: '12:30' }, done: {} });
    expect(screen.getByText('ออกจากบ้าน 09:30 · กลับถึงบ้าน 12:30')).toBeInTheDocument();
    expect(screen.getByText('เลื่อนเร็วขึ้น ให้เสร็จก่อนออกจากบ้าน')).toBeInTheDocument();
    expect(screen.getByText('ฟีดอาหาร 13:00 ถึง 14:00')).toBeInTheDocument();
  });

  it('a set first feed time is saved from the time box', () => {
    const onDay = vi.fn();
    view({ done: {} }, onDay);
    fireEvent.change(screen.getAllByLabelText('เวลาเริ่มฟีด')[0] as HTMLElement, { target: { value: '09:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'ใช้เวลานี้' }));
    expect(onDay).toHaveBeenCalledWith({ firstStart: '09:00', done: {} });
  });

  it('bangkokNow reads Thai time', () => {
    expect(bangkokNow(new Date('2026-12-19T01:05:00Z'))).toBe('08:05');
  });
});
