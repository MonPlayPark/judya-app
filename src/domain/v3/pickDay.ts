// A day picked for an order or a receipt that happened earlier (owner fix 4 ธ.ค. 2569: an order made on the 2nd was entered on the 4th).
// Pure: today is passed in.
import { addDays, type IsoDate } from '../calc';

/** How far back a day may be picked. */
export const PICK_DAY_LIMIT = 60;

/** Error text for a picked day, or null when it is fine. Empty = today. */
export function pickDayProblem(day: string, today: IsoDate): string | null {
  if (day === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return 'วันที่ไม่ถูกต้อง';
  if (day > today) return 'เลือกวันในอนาคตไม่ได้';
  if (day < addDays(today, -PICK_DAY_LIMIT)) return `ย้อนหลังได้ไม่เกิน ${PICK_DAY_LIMIT} วัน`;
  return null;
}

/** The time stamp of a picked day: now for today (or empty), noon Bangkok time for an earlier day. */
export function isoOfDay(day: string, today: IsoDate, nowIso: string): string {
  return day === '' || day === today ? nowIso : `${day}T12:00:00+07:00`;
}
