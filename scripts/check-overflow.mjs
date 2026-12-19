// Visual check (V1): at 360 and 412px wide and all 3 font sizes, no page may scroll sideways.
// Run:  npm run build && npm run check:overflow   (needs Chromium; set CHROMIUM_PATH if it is not at the default place)
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

const PORT = 4173;
const ORIGIN = `http://localhost:${PORT}`;
const BASE = `${ORIGIN}/judya-app/`;
const WIDTHS = [360, 412];
const SIZES = ['n', 'm', 'l'];
// v3 Home (M4 PR 4): the real data route (a new user = S0) and the six demo states. Checked for sideways overflow
// like every page, and also for text under the minimum size and tap targets under 44px on v3 pages (route starts with #/n).
const V3_ROUTES = ['/', '/n', '/no-such-page', '/old', // M4 PR 7b: an unknown or retired route opens Home
   '/n?demo=normal', '/n?demo=alert', '/n?demo=empty0', '/n?demo=empty1', '/n?demo=notoday', '/n?demo=backup',
  '/n/feed', // tube feeding plan (real data, empty)
  // v3 medicine list (M4 PR 5a): real data (empty), every demo, the house tab and both folded sections open
  '/n/meds', '/n/meds?demo=normal', '/n/meds?demo=normal&open=stopped', '/n/meds?demo=normal&tab=house', '/n/meds?demo=normal&open=deleted',
  '/n/meds?demo=nomember', '/n/meds?demo=nomeds', '/n/meds?demo=nohouse&tab=house',
  // v3 medicine detail (M4 PR 5b): every view and every bottom sheet, a missing medicine, and the house medicine sheets
  '/n/meds/a4?demo=normal', '/n/meds/a4?demo=normal&sheet=refill', '/n/meds/a4?demo=normal&sheet=stop', '/n/meds/a4?demo=normal&sheet=history',
  '/n/meds/a9?demo=cream', '/n/meds/a9?demo=cream&sheet=refill', '/n/meds/a7?demo=stopped', '/n/meds/a7?demo=stopped&sheet=resume',
  '/n/meds/a10?demo=notdaily', '/n/meds/nope?demo=normal', '/n/meds/zzz',
  '/n/meds?demo=normal&tab=house&item=h3', '/n/meds?demo=normal&tab=house&item=h3&sheet=refill', '/n/meds?demo=normal&tab=house&item=h4',
  // v3 add member (M4 PR 6a): blank, with members already there, the picture sheet, the sheet after saving, and a list with a cream
  '/n/members/new', '/n/members/new?demo=nomember', '/n/members/new?demo=normal', '/n/members/new?demo=nomember&sheet=avatars',
  '/n/members/new?demo=nomember&sheet=done', '/n/meds?demo=cream',
  // v3 add medicine (M4 PR 6b): step 1 new / found in the house / same house name, the schedule step and the stock step first views
  '/n/meds/new', '/n/meds/new?demo=normal', '/n/meds/new?demo=nomember', '/n/meds/new?demo=normal&name=Metformin', '/n/meds/new?demo=normal&type=house&name=ยาธาตุน้ำขาว',
  '/n/meds/new?demo=normal&person=p2&name=ยาใหม่ทดสอบ&step=2', '/n/meds/new?demo=normal&person=p2&name=ยาใหม่ทดสอบ&step=3', '/n/meds/new?demo=normal&type=house&name=ยาสามัญใหม่&step=2',
  // v3 data and backup page (M4 PR 6c): real data (empty), a recent backup, never backed up, the 14-day warning, nothing but house medicines,
  // every restore error, and the confirm sheet
  '/n/settings/data', '/n/settings/data?demo=normal', '/n/settings/data?demo=backup', '/n/settings/data?demo=normal&backup=old', '/n/settings/data?demo=nomeds',
  '/n/settings/data?demo=normal&error=not_json', '/n/settings/data?demo=normal&error=wrong_version', '/n/settings/data?demo=normal&error=invalid',
  '/n/settings/data?demo=normal&error=too_big', '/n/settings/data?demo=normal&error=save_failed', '/n/settings/data?demo=normal&sheet=confirm',
  '/n/settings/data?demo=normal&backup=old&error=wrong_version',
  // v3 order draft (M4 PR 11.2): real data (empty), the three demo houses, the add sheet (both tabs, a repeated name, a name that is in the list),
  // the unit sheet, and the add sheet on a house with nothing to suggest / no medicine at all
  '/n/order', '/n/order?demo=normal&orders=waiting&screen=history', '/n/order?demo=normal&orders=history&screen=history', '/n/order?demo=normal&orders=history&screen=receive&order=o1', '/n/order?demo=normal&orders=history&screen=receive&order=o2', '/n/order?demo=normal&screen=history', '/n/order?demo=normal', '/n/order?demo=nolow', '/n/order?demo=nomeds',
  '/n/order?demo=normal&sheet=add&tab=meds', '/n/order?demo=normal&sheet=add&tab=new', '/n/order?demo=normal&sheet=add&tab=new&name=Simvastatin',
  '/n/order?demo=normal&sheet=add&tab=new&name=Meto', '/n/order?demo=normal&sheet=unit', '/n/order?demo=normal&sheet=unit&item=med:m8',
  '/n/order?demo=nolow&sheet=add&tab=meds', '/n/order?demo=nomeds&sheet=add&tab=meds', '/n/order?demo=nomeds&sheet=add&tab=new',
  // order message (M4 PR 11.3b-1): the card with an empty / filled recipient, delivery and pick-up, the recipient sheet, the "not complete" sheet
  // shop choice (M4 PR 11.3b-2a): no shop yet, three shops, switch off, a shop that misses prices with its price sheet, delivery and pick-up chosen, the shop form
  '/n/order?demo=normal&shops=three', '/n/order?demo=normal&shops=three&shipping=off', '/n/order?demo=normal&shops=three&sheet=prices&shop=s3',
  '/n/order?demo=normal&shops=three&recipient=full&shop=s1', '/n/order?demo=normal&shops=three&recipient=full&shop=s3', '/n/order?demo=normal&sheet=shop',
  '/n/order?demo=normal&recipient=full', '/n/order?demo=normal&recipient=full&shops=three&shop=s2', '/n/order?demo=normal&sheet=recipient',
  '/n/order?demo=normal&sheet=incomplete', '/n/order?demo=normal&recipient=full&sheet=recipient', '/n/order?demo=nolow&recipient=full',
  // v3 shops page (M4 PR 11.3a): real data (empty), an empty house, three shops, a 40-letter name, the add form (delivery), the edit form
  '/n/shops', '/n/shops?demo=empty', '/n/shops?demo=normal', '/n/shops?demo=long', '/n/shops?demo=normal&sheet=add', '/n/shops?demo=long&sheet=edit&item=s1',
  '/n/shops?demo=normal&sheet=edit&item=s3',
  // v3 edit medicine (M4 PR 8a): the edit sheet on the detail page, the page for a tablet box, a cream, a medicine other people use, and two house medicines
  '/n/meds/a4?demo=normal&sheet=edit', '/n/meds/a4/edit?demo=normal', '/n/meds/a9/edit?demo=cream', '/n/meds/a3/edit?demo=normal', '/n/meds/a7/edit?demo=stopped',
  '/n/meds/nope/edit?demo=normal', '/n/house/h5/edit?demo=normal', '/n/house/h4/edit?demo=normal', '/n/house/h2/edit?demo=normal',
  // v3 change how to take (M4 PR 8b): clean, a cream, a syrup, four meals, an every-N-hours medicine (card, no bar), a stopped one, a missing one
  '/n/meds/a4/dose?demo=normal', '/n/meds/a9/dose?demo=cream', '/n/meds/a11/dose?demo=dose', '/n/meds/a12/dose?demo=dose', '/n/meds/a14/dose?demo=dose',
  '/n/meds/a7/dose?demo=stopped', '/n/meds/nope/dose?demo=normal',
  // v3 price per shop (M4 PR 13): card with 3 shops (2 priced), no shops, cream, a stopped medicine (no card), the house sheet with the card
  '/n/meds/a4?demo=price', '/n/meds/a4?demo=normal', '/n/meds/a9?demo=price', '/n/meds/a7?demo=stopped', '/n/meds?demo=price&tab=house&item=h5',
  // v3 members tab (M4 PR 9): list, list with the taken-out section open, empty, one member (with / without medicines, 6 medicines of a busy person), the remove question, the edit form
  '/n/members', '/n/members?demo=members', '/n/members?demo=members&open=removed', '/n/members?demo=nomember',
  '/n/members/p1?demo=members', '/n/members/p4?demo=members', '/n/members/p1?demo=members&sheet=remove', '/n/members/p1/edit?demo=members', '/n/members/p3/edit?demo=members',
  '/n/members/p1/edit?demo=members&sheet=remove', '/n/members/nope?demo=members',
  // v3 allergy, treatment rights, side effects (M4 PR 10): the three allergy states, the add and confirm sheets, detail with each state, the coverage form, the side-effect card and sheet, the add-medicine warning
  '/n/members/p1/allergy?demo=members', '/n/members/p2/allergy?demo=members', '/n/members/p3/allergy?demo=members',
  '/n/members/p1/allergy?demo=members&sheet=add', '/n/members/p1/allergy?demo=members&sheet=confirm',
  '/n/members/p3/allergy?demo=members&sheet=add&drug=' + encodeURIComponent('ยาตัวอย่างสำหรับทดสอบชื่อยาที่ยาวมากเกือบหกสิบตัวอักษรพอดี') + '&symptom=' + encodeURIComponent('ผื่นคัน'),
  '/n/members/p2?demo=members', '/n/members/p3?demo=members', '/n/members/p4/edit?demo=members', '/n/members/p2/edit?demo=members',
  '/n/meds/a1?demo=members', '/n/meds/a1?demo=members&sheet=effects',
  '/n/meds/new?demo=members&person=p3&name=' + encodeURIComponent('ยาตัวอย่าง Z 500 mg'),
  // v3 doctor summary (M4 PR 15a): a normal summary, one with allergies listed, a member with no medicines, a missing member, the Home picker sheet
  '/n/members/p1/summary?demo=members', '/n/members/p3/summary?demo=members', '/n/members/p4/summary?demo=members', '/n/members/nope/summary?demo=members',
  '/n?demo=normal&sheet=doctor', '/n/members/p4?demo=members',
  // v3 settings (M4 PR 14): the list and the four group pages, real data (empty) and demo houses
  '/n/settings', '/n/settings?demo=normal', '/n/settings?demo=backup', '/n/settings/font', '/n/settings/font?demo=normal', '/n/settings/reminders', '/n/settings/reminders?demo=normal',
  '/n/settings/order', '/n/settings/order?demo=normal', '/n/settings/about', '/n/settings/about?demo=normal'];

// v3 shops page (M4 PR 11.3a): states that need pressing (pick-up form, wrong values, long values, the delete question).
const SHOPS_ADD = '/n/shops?demo=normal&sheet=add';
const fill = (page, label, value) => page.getByLabel(label, { exact: true }).fill(value);
const SHOPS_SCENARIOS = [
  ['add, pick-up', SHOPS_ADD, async (page) => { await click(page, 'ไปรับเอง'); }],
  ['add, wrong values', SHOPS_ADD, async (page) => { await fill(page, 'ชื่อร้าน', 'ก'); await fill(page, 'เบอร์โทร (ไม่บังคับ)', 'abc'); await click(page, 'บันทึก'); }],
  ['add, same name', SHOPS_ADD, async (page) => { await fill(page, 'ชื่อร้าน', 'ร้านทดสอบ ก'); await fill(page, 'ค่าส่ง', '40'); await click(page, 'บันทึก'); }],
  ['add, long values', SHOPS_ADD, async (page) => { await fill(page, 'ชื่อร้าน', 'ก'.repeat(40)); await fill(page, 'เบอร์โทร (ไม่บังคับ)', '+66 2 123 4567 000 00'); await fill(page, 'ค่าส่ง', '1234567.89'); }],
  ['edit, delete question', '/n/shops?demo=normal&sheet=edit&item=s1', async (page) => { await click(page, 'ลบร้านนี้'); }],
  ['edit long, delete question', '/n/shops?demo=long&sheet=edit&item=s1', async (page) => { await click(page, 'ลบร้านนี้'); }],
  ['saved toast', SHOPS_ADD, async (page) => { await fill(page, 'ชื่อร้าน', 'ร้านทดสอบ ง'); await fill(page, 'ค่าส่ง', '20'); await click(page, 'บันทึก'); }],
];

// v3 edit medicine (M4 PR 8a): states that need pressing (boards #24 - #27 and the cases the board does not draw). Same shape as ADD_SCENARIOS.
const EDIT = '/n/meds/a4/edit?demo=normal';
const EDIT_HOUSE = '/n/house/h5/edit?demo=normal';
const EDIT_SCENARIOS = [
  ['tablet box, name changed (chip, enabled bar)', EDIT, async (page) => { await fill(page, /^ชื่อยา/, 'ก'); }],
  ['tablet box, long name + duplicate note', EDIT, async (page) => { await page.getByLabel(/^ชื่อยา/).fill('Simvastatin'); }],
  ['tablet box, name empty (required missing)', EDIT, async (page) => { await page.getByLabel(/^ชื่อยา/).fill(''); }],
  ['tablet box, required pack box empty', EDIT, async (page) => { await page.getByLabel('จำนวนแผงต่อกล่อง').fill(''); }],
  ['tablet box, wrong strength', EDIT, async (page) => { await page.getByLabel('ความแรง (ไม่บังคับ)').fill('abc'); }],
  ['tablet box, long numbers', EDIT, async (page) => { for (const l of ['จำนวนแผงต่อกล่อง', 'จำนวนเม็ดต่อแผง']) await page.getByLabel(l).fill('9'.repeat(5)); await page.getByLabel('จำนวน กล่อง').fill('9'.repeat(5)); }],
  ['tablet box, wrong count', EDIT, async (page) => { await page.getByLabel('จำนวน แผง').fill('abc'); }],
  ['tablet, bought as strip', EDIT, async (page) => { await click(page, 'แผง'); }],
  ['tablet, bought as bottle', EDIT, async (page) => { await click(page, 'ขวด/กระปุก'); }],
  ['tablet, not counted', EDIT, async (page) => { await click(page, 'ไม่นับสต็อก'); }],
  ['confirm sheet (pack size changed)', EDIT, async (page) => { await page.getByLabel('จำนวนเม็ดต่อแผง').fill('14'); await click(page, 'บันทึกการแก้ไข'); }],
  ['confirm sheet (bought as and count changed)', EDIT, async (page) => { await click(page, 'แผง'); await page.getByLabel('จำนวนเม็ดต่อแผง').fill('99999'); await page.getByLabel('จำนวน แผง').fill('99999'); await click(page, 'บันทึกการแก้ไข'); }],
  ['kind sheet (tablet to liquid)', EDIT, async (page) => { await page.getByRole('button', { name: /ยาน้ำ/ }).click(); }],
  ['liquid after the kind sheet (pack empty, dose note)', EDIT, async (page) => { await page.getByRole('button', { name: /ยาน้ำ/ }).click(); await click(page, 'เปลี่ยนชนิดยา'); }],
  ['sachet after the kind sheet (pack empty)', EDIT, async (page) => { await page.getByRole('button', { name: /ผงชงดื่ม/ }).click(); await click(page, 'เปลี่ยนชนิดยา'); }],
  ['cream after the kind sheet', EDIT, async (page) => { await page.getByRole('button', { name: /ครีม/ }).click(); await click(page, 'เปลี่ยนชนิดยา'); }],
  ['other after the kind sheet', EDIT, async (page) => { await page.getByRole('button', { name: /อื่นๆ/ }).click(); await click(page, 'เปลี่ยนชนิดยา'); }],
  ['cream, counted by the tube', '/n/meds/a9/edit?demo=cream', async () => {}],
  ['cream, bought as bottle', '/n/meds/a9/edit?demo=cream', async (page) => { await click(page, 'ขวด'); }],
  ['shared medicine, notes (pack and stock)', '/n/meds/a3/edit?demo=normal', async (page) => { await click(page, 'แผง'); }],
  ['shared medicine, kind sheet (only ตกลง)', '/n/meds/a3/edit?demo=normal', async (page) => { await page.getByRole('button', { name: /ผงชงดื่ม/ }).click(); }],
  ['shared medicine, not counted (note under expiry)', '/n/meds/a3/edit?demo=normal', async (page) => { await click(page, 'ไม่นับสต็อก'); }],
  ['house, count changed', EDIT_HOUSE, async (page) => { await page.getByLabel('จำนวน แผง').fill('9'.repeat(5)); }],
  ['house, confirm sheet', EDIT_HOUSE, async (page) => { await page.getByLabel('จำนวน แผง').fill('6'); await click(page, 'บันทึกการแก้ไข'); }],
  ['house, unit changed (confirm sheet)', EDIT_HOUSE, async (page) => { await click(page, 'เม็ด'); await click(page, 'บันทึกการแก้ไข'); }],
  ['house, not counted', EDIT_HOUSE, async (page) => { await click(page, 'ไม่นับสต็อก'); }],
  ['house, kind sheet (no dose link)', EDIT_HOUSE, async (page) => { await page.getByRole('button', { name: /ยาน้ำ/ }).click(); }],
  ['house, long name and duplicate note', EDIT_HOUSE, async (page) => { await page.getByLabel(/^ชื่อยา/).fill('ยาธาตุน้ำขาว'); }],
  ['house, wrong count', EDIT_HOUSE, async (page) => { await page.getByLabel('จำนวน แผง').fill('abc'); }],
  ['house liquid, kind changed to tablet', '/n/house/h2/edit?demo=normal', async (page) => { await page.getByRole('button', { name: /ยาเม็ด/ }).click(); await click(page, 'เปลี่ยนชนิดยา'); }],
  ['saved (back to the medicine page, message)', EDIT, async (page) => { await page.getByLabel(/^ชื่อยา/).fill('Vitamin D3'); await click(page, 'บันทึกการแก้ไข'); }],
  ['saved house (back to the list, message)', EDIT_HOUSE, async (page) => { await page.getByLabel(/^ชื่อยา/).fill('พาราเซตามอล'); await click(page, 'บันทึกการแก้ไข'); }],
  ['detail edit sheet, dose row pressed (message)', '/n/meds/a4?demo=normal&sheet=edit', async (page) => { await page.getByRole('link', { name: /เปลี่ยนวิธีกิน/ }).waitFor(); }], // 8b: the faded row became a link, so it is no longer pressed here
  ['house info sheet with the edit link', '/n/meds?demo=normal&tab=house&item=h5', async () => {}],
];

// v3 members tab (M4 PR 9): states that need pressing (restore message, a 40-letter name with the same-name warning, a wrong year, the picture sheet).
const MEMBER_SCENARIOS = [
  ['list, restore (message)', '/n/members?demo=members&open=removed', async (page) => { await page.getByRole('button', { name: /^นำกลับ/ }).click(); }],
  ['detail, remove question', '/n/members/p2?demo=members', async (page) => { await click(page, 'นำสมาชิกออก'); }],
  ['edit, 40-letter name and same-name warning', '/n/members/p1/edit?demo=members', async (page) => { await page.getByLabel('ชื่อที่เรียก').fill('คุณแม่'); await page.getByLabel('ชื่อที่เรียก').fill('ก'.repeat(40)); }],
  ['edit, same name as another member', '/n/members/p1/edit?demo=members', async (page) => { await page.getByLabel('ชื่อที่เรียก').fill('คุณแม่'); }],
  ['edit, wrong year', '/n/members/p1/edit?demo=members', async (page) => { await page.getByLabel('ปีเกิด (พ.ศ.)').fill('2399'); }],
  ['edit, picture sheet', '/n/members/p1/edit?demo=members&sheet=avatars', async () => {}],
  ['edit, remove question', '/n/members/p3/edit?demo=members', async (page) => { await click(page, 'นำสมาชิกออก'); }],
  // M4 PR 10
  ['allergy, delete question (last-item words)', '/n/members/p3/allergy?demo=members', async (page) => { await page.getByRole('button', { name: /^ลบ / }).first().click(); }],
  ['allergy, confirmed in a demo', '/n/members/p1/allergy?demo=members', async (page) => { await click(page, 'ยืนยันว่าไม่มีประวัติแพ้ยา'); await page.getByRole('button', { name: 'ยืนยัน', exact: true }).click(); }],
  ['allergy, add sheet with 60 + 200 letters', '/n/members/p1/allergy?demo=members&sheet=add', async (page) => { await page.getByLabel('ชื่อยาที่แพ้ *').fill('ก'.repeat(60)); await page.getByLabel('อาการที่เกิด *').fill('ข'.repeat(200)); }],
  ['edit, private insurance with a long company', '/n/members/p1/edit?demo=members', async (page) => { await click(page, 'ประกันเอกชน'); await page.getByLabel('ชื่อบริษัทประกัน (ไม่บังคับ)').fill('บ'.repeat(60)); }],
  ['medicine, side effects 500 letters', '/n/meds/a1?demo=members&sheet=effects', async (page) => { await page.getByRole('textbox').fill('ผ'.repeat(500)); }],
  // M4 PR 15a
  ['summary, 3000 letters (long message warning)', '/n/members/p1/summary?demo=members', async (page) => { await page.getByLabel('ข้อความสรุปให้แพทย์').fill('ก'.repeat(3000)); }],
  ['summary, edited (reset link)', '/n/members/p1/summary?demo=members', async (page) => { await page.getByLabel('ข้อความสรุปให้แพทย์').fill('แก้ข้อความ'); }],
  ['medicine, stopped for an allergy (link)', '/n/meds/a1?demo=members&sheet=stop', async (page) => { await click(page, 'แพ้ยา'); await page.getByPlaceholder('เช่น ผื่นคัน บวม คลื่นไส้ ใจสั่น').fill('ผื่นคัน'); await click(page, 'ยืนยันหยุดยา'); }],
];

// v3 add medicine (M4 PR 6b): states that need pressing. Each one opens `route`, runs the clicks, then is measured like the rest.
const ADD = '/n/meds/new?demo=normal&person=p2&name=ยาใหม่ทดสอบ';
const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
const ADD_SCENARIOS = [
  ['step 2, four periods', `${ADD}&step=2`, async (page) => { for (const n of ['กลางวัน', 'เย็น', 'ก่อนนอน']) await click(page, n); }],
  ['step 2, weekdays', `${ADD}&step=2`, async (page) => { await click(page, 'เลือกวัน'); await click(page, 'พฤ'); }],
  ['step 2, every N hours', `${ADD}&step=2`, async (page) => { await click(page, 'ทุกกี่ชั่วโมง'); await click(page, 'กินกี่วัน'); await page.getByLabel('จำนวนวันที่กิน').fill('7'); }],
  ['step 2, liquid over 30 ml', `${ADD}&step=2&kind=liquid`, async (page) => { for (let i = 0; i < 11; i += 1) await click(page, 'เพิ่ม เช้า'); }],
  ['step 2, cream', `${ADD}&step=2&kind=cream`, async () => {}],
  ['step 3, box (nothing typed)', `${ADD}&step=3`, async () => {}],
  ['step 3, box filled', `${ADD}&step=3`, async (page) => { await page.getByLabel('จำนวนแผงต่อกล่อง').fill('3'); await page.getByLabel('จำนวนเม็ดต่อแผง').fill('10'); await page.getByLabel('จำนวน กล่อง', { exact: true }).fill('1'); await page.getByLabel('จำนวน แผง').fill('2'); await page.getByLabel('จำนวน เม็ดเศษ').fill('3'); }],
  ['step 3, strip', `${ADD}&step=3`, async (page) => { await click(page, 'แผง'); }],
  ['step 3, bottle', `${ADD}&step=3`, async (page) => { await click(page, 'ขวด/กระปุก'); await page.getByLabel('จำนวนเม็ดต่อขวด').fill('100'); }],
  ['step 3, not counted', `${ADD}&step=3`, async (page) => { await click(page, 'ไม่นับสต็อก'); }],
  ['step 3, liquid', `${ADD}&step=3&kind=liquid`, async (page) => { await page.getByLabel('ปริมาณต่อขวด').fill('60'); }],
  ['step 3, cream', `${ADD}&step=3&kind=cream`, async () => {}],
  ['step 3, drops', `${ADD}&step=3&kind=drops`, async () => {}],
  ['step 3, sachet', `${ADD}&step=3&kind=sachet`, async () => {}],
  ['step 3, sachet single', `${ADD}&step=3&kind=sachet`, async (page) => { await click(page, 'ซองเดี่ยว'); }],
  ['step 3, other', `${ADD}&step=3&kind=other`, async () => {}],
  ['step 3, house', '/n/meds/new?demo=normal&type=house&name=ยาสามัญใหม่&step=2', async (page) => { await click(page, 'แผง'); }],
  ['step 3, existing medicine', '/n/meds/new?demo=normal&name=VitaminD', async (page) => { await page.getByRole('button', { name: /คุณแม่/ }).click(); await page.getByRole('button', { name: 'เพิ่มให้คุณแม่ด้วย' }).click(); await page.getByRole('button', { name: 'ถัดไป' }).click(); }],
  ['dose confirm sheet', `${ADD}&step=2&kind=liquid`, async (page) => { for (let i = 0; i < 11; i += 1) await click(page, 'เพิ่ม เช้า'); await click(page, 'ถัดไป'); await click(page, 'ไม่นับสต็อก'); await click(page, 'บันทึกยา'); }],
];

// v3 change how to take (M4 PR 8b): states that need pressing (boards #42 - #49, #52 and the cases the board does not draw). Same shape as ADD_SCENARIOS.
const DOSE = '/n/meds/a4/dose?demo=normal';
const plusTwice = async (page) => { await click(page, 'เพิ่มจำนวน เช้า'); await click(page, 'เพิ่มจำนวน เช้า'); };
const pickDays = async (page, names) => { await click(page, 'ตั้งเช้าเพิ่มเติม'); for (const n of names) await click(page, n); };
const DOSE_SCENARIOS = [
  ['edited (chip, summary, enabled bar)', DOSE, plusTwice],
  ['new meal (chip เพิ่มใหม่)', DOSE, async (page) => { await click(page, 'กลางวัน'); }],
  ['removed meal (ตัดออก)', DOSE, async (page) => { await click(page, 'เย็น'); }],
  ['low stock (yellow chip)', '/n/meds/a13/dose?demo=dose', plusTwice],
  ['chosen days, shown in weeks', DOSE, async (page) => { await pickDays(page, ['อาทิตย์', 'อังคาร', 'พฤหัสบดี', 'เสาร์']); await click(page, 'เสร็จ'); }],
  ['liquid edited', '/n/meds/a11/dose?demo=dose', plusTwice],
  ['liquid, meal sheet (spoon pills)', '/n/meds/a11/dose?demo=dose', async (page) => { await click(page, 'ตั้งเช้าเพิ่มเติม'); }],
  ['cream, all four meals', '/n/meds/a9/dose?demo=cream', async (page) => { await click(page, 'เย็น'); await click(page, 'กลางวัน'); await click(page, 'ก่อนนอน'); }],
  ['4 meals edited', '/n/meds/a12/dose?demo=dose', plusTwice],
  ['4 meals, long sub-lines (chosen days)', '/n/meds/a12/dose?demo=dose', async (page) => { await pickDays(page, ['อาทิตย์']); await click(page, 'เสร็จ'); }],
  ['discard sheet', DOSE, async (page) => { await plusTwice(page); await click(page, 'กลับ (มีการแก้ค้างอยู่)'); }],
  ['meal sheet open', DOSE, async (page) => { await click(page, 'ตั้งเช้าเพิ่มเติม'); }],
  ['meal sheet, days chosen', DOSE, async (page) => { await pickDays(page, ['อาทิตย์', 'เสาร์']); }],
  ['stepper at the lowest and the highest', DOSE, async (page) => { await click(page, 'ลดจำนวน เช้า'); for (let i = 0; i < 6; i += 1) await click(page, 'เพิ่มจำนวน เย็น'); }],
  ['reason "ปรับเอง", a 200-letter note', DOSE, async (page) => { await plusTwice(page); await page.getByRole('radio', { name: 'ปรับเอง หรืออื่นๆ' }).click(); await page.getByLabel('หมายเหตุ (ไม่บังคับ)').fill('ก'.repeat(200)); }],
  ['saved (back to the medicine page, message)', DOSE, async (page) => { await plusTwice(page); await click(page, 'บันทึกการเปลี่ยนแปลง'); }],
];

// v3 order draft (M4 PR 11.2): states that need pressing. Same shape as ADD_SCENARIOS.
const ORD = '/n/order?demo=normal';
const HIST = '/n/order?demo=normal&orders=history&screen=history';
const RECV = '/n/order?demo=normal&orders=history&screen=receive&order=o1';
const RECV_REST = '/n/order?demo=normal&orders=history&screen=receive&order=o2';
const NOLOW = '/n/order?demo=nolow'; // many medicines to pick from: the search box and "see more" show
const SH3 = '/n/order?demo=normal&shops=three';
const LONGSHOP = `${SH3}&recipient=full`;
const ORDER_SCENARIOS = [
  // shop choice (M4 PR 11.3b-2a)
  ['shops, none yet (big button)', ORD, async () => {}],
  ['shops, none yet, form opened', ORD, async (page) => { await click(page, 'เพิ่มร้านแรก'); }],
  ['shops, form with a long name', ORD, async (page) => { await click(page, 'เพิ่มร้านแรก'); await page.getByLabel(/ชื่อร้าน/).fill('ร้านทดสอบ' + 'ก'.repeat(31)); await click(page, 'บันทึก'); }],
  ['shops, three compared', SH3, async () => {}],
  ['shops, fee switch off', SH3, async (page) => { await page.getByRole('switch').click(); }],
  ['shops, price sheet', SH3, async (page) => { await page.getByRole('button', { name: /^ใส่ราคา/ }).click(); }],
  ['shops, price sheet, wrong value', SH3, async (page) => { await page.getByRole('button', { name: /^ใส่ราคา/ }).click(); await page.getByLabel(/^ราคาต่อ หลอด/).fill('0'); await click(page, 'บันทึกราคา'); }],
  ['shops, price sheet, long value', SH3, async (page) => { await page.getByRole('button', { name: /^ใส่ราคา/ }).click(); await page.getByLabel(/^ราคาต่อ หลอด/).fill('9'.repeat(30)); }],
  ['shops, delivery shop chosen', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ก' }).click(); }],
  ['shops, pick-up shop chosen', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ข' }).click(); }],
  ['shops, shop that misses prices chosen', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ค' }).click(); }],
  ['shops, many lines (+ pressed 40 times) with a shop chosen', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ก' }).click(); const plus = page.getByRole('button', { name: /^เพิ่มจำนวน/ }).first(); for (let i = 0; i < 40; i += 1) await plus.click(); }],
  // order saved (M4 PR 11.3b-2b)
  ['book sheet, shop with every price', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ก' }).click(); await click(page, 'บันทึกว่าสั่งแล้ว'); }],
  ['book sheet, shop that misses prices (boxes)', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ค' }).click(); await click(page, 'บันทึกว่าสั่งแล้ว'); }],
  ['book sheet, wrong price', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ค' }).click(); await click(page, 'บันทึกว่าสั่งแล้ว'); await page.getByRole('dialog').getByLabel(/^ราคาต่อ หลอด/).fill('0'); await page.getByRole('dialog').getByRole('button', { name: 'สั่งแล้ว' }).click(); }],
  ['book sheet, long price typed', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ค' }).click(); await click(page, 'บันทึกว่าสั่งแล้ว'); await page.getByRole('dialog').getByLabel(/^ราคาต่อ หลอด/).fill('9'.repeat(30)); }],
  ['after booking (toast, lines gone)', LONGSHOP, async (page) => { await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ก' }).click(); await click(page, 'บันทึกว่าสั่งแล้ว'); await page.getByRole('dialog').getByRole('button', { name: 'สั่งแล้ว' }).click(); }],
  ['badge "สั่งแล้ว รอรับ"', `${ORD}&orders=waiting`, async () => {}],
  ['badge, long quantity (+ pressed 40 times)', `${ORD}&orders=waiting`, async (page) => { const plus = page.getByRole('button', { name: /^เพิ่มจำนวน/ }).first(); for (let i = 0; i < 40; i += 1) await plus.click(); }],
  // order history (M4 PR 11.4)
  ['history, filter "รอรับของ"', HIST, async (page) => { await click(page, 'รอรับของ'); }],
  ['history, filter "รับแล้ว"', HIST, async (page) => { await click(page, 'รับแล้ว'); }],
  ['history, empty category', '/n/order?demo=normal&screen=history', async (page) => { await click(page, 'รับแล้ว'); }],
  ['history, cancel sheet', HIST, async (page) => { await click(page, 'ยกเลิกใบสั่ง'); }],
  ['history, cancel done (toast above the menu)', HIST, async (page) => { await click(page, 'ยกเลิกใบสั่ง'); await page.getByRole('dialog').getByRole('button', { name: 'ยกเลิกใบสั่ง', exact: true }).click(); }],
  ['history, reorder (toast on the order page)', HIST, async (page) => { await page.getByRole('button', { name: /^สั่งซ้ำ/ }).first().click(); }],
  // layout of the bottom bar and the floating messages (M4 PR 11.3b-2b fix)
  ['toast, price saved', SH3, async (page) => { await page.getByRole('button', { name: /^ใส่ราคา/ }).click(); await page.getByLabel(/^ราคาต่อ หลอด/).fill('80'); await click(page, 'บันทึกราคา'); }],
  ['toast, text copied (no shop chosen)', '/n/order?demo=normal&recipient=full&shops=three', async (page) => { await click(page, 'คัดลอกข้อความ'); }],
  ['toast, long quantity and booking', LONGSHOP, async (page) => { const plus = page.getByRole('button', { name: /^เพิ่มจำนวน/ }).first(); for (let i = 0; i < 40; i += 1) await plus.click(); await page.getByRole('button', { name: 'เลือกร้าน ร้านทดสอบ ก' }).click(); await click(page, 'บันทึกว่าสั่งแล้ว'); await page.getByRole('dialog').getByRole('button', { name: 'สั่งแล้ว' }).click(); }],
  ['bar, one medicine ticked', ORD, async (page) => { for (const box of await page.getByRole('checkbox').all()) await box.uncheck(); await page.getByRole('checkbox').first().check(); }],
  ['bar, no waiting order, many lines on the page', `${NOLOW}&sheet=add&tab=meds`, async (page) => { await page.getByRole('button', { name: /^เพิ่ม /  }).first().click(); await page.getByRole('button', { name: 'ปิด', exact: true }).click(); }],
  // order message (M4 PR 11.3b-1)
  ['message, nothing ticked', '/n/order?demo=normal&recipient=full', async (page) => { for (const box of await page.getByRole('checkbox').all()) await box.uncheck(); }],
  ['message, long recipient (300 + 60 + 20 letters)', '/n/order?demo=normal', async (page) => { await click(page, /^ข้อมูลผู้รับ/); await page.getByLabel(/^ที่อยู่/).fill('ก'.repeat(300)); await page.getByLabel('ชื่อผู้รับ').fill('ข'.repeat(60)); await page.getByLabel('เบอร์โทร').fill('1'.repeat(20)); await click(page, 'บันทึก'); }],
  ['message, long recipient, pick-up', '/n/order?demo=normal&recipient=full&shops=three&shop=s2', async (page) => { await click(page, /^ข้อมูลผู้รับ/); await page.getByLabel('ชื่อผู้รับ').fill('ข'.repeat(60)); await page.getByLabel('เบอร์โทร').fill('1'.repeat(20)); await click(page, 'บันทึก'); }],
  ['message, wrong values in the sheet', '/n/order?demo=normal&sheet=recipient', async (page) => { await page.getByLabel(/^ที่อยู่/).fill('ก'.repeat(301)); await page.getByLabel('เบอร์โทร').fill('abc'); await click(page, 'บันทึก'); }],
  ['message, copy with no recipient (sheet)', '/n/order?demo=normal', async (page) => { await click(page, 'คัดลอกข้อความ'); }],
  ['message, many lines (+ pressed 40 times)', '/n/order?demo=normal&recipient=full', async (page) => { const plus = page.getByRole('button', { name: /^เพิ่มจำนวน/ }).first(); for (let i = 0; i < 40; i += 1) await plus.click(); }],
  ['nothing ticked', ORD, async (page) => { for (const box of await page.getByRole('checkbox').all()) await box.uncheck(); }],
  ['long quantity (+ pressed 40 times)', ORD, async (page) => { const plus = page.getByRole('button', { name: /^เพิ่มจำนวน/ }).first(); for (let i = 0; i < 40; i += 1) await plus.click(); }],
  ['add sheet, see all', `${NOLOW}&sheet=add&tab=meds`, async (page) => { await page.getByRole('button', { name: /^ดูเพิ่ม/ }).click(); }],
  ['add sheet, search finds nothing', `${NOLOW}&sheet=add&tab=meds`, async (page) => { await page.getByLabel('ค้นหาชื่อยา').fill('zzzz'); }],
  ['add sheet, one added (toast)', `${ORD}&sheet=add&tab=meds`, async (page) => { await page.getByRole('button', { name: /^เพิ่ม Losartan/ }).click(); }],
  ['new medicine, box with count', `${ORD}&sheet=add&tab=new&name=ยาใหม่ทดสอบ`, async (page) => { await click(page, 'กล่อง'); await page.getByLabel(/ต่อกล่อง/).fill('30'); }],
  ['new medicine, other kind (typed unit)', `${ORD}&sheet=add&tab=new&name=ยาใหม่ทดสอบ`, async (page) => { await click(page, 'อื่นๆ'); }],
  ['new medicine, liquid', `${ORD}&sheet=add&tab=new&name=ยาใหม่ทดสอบ`, async (page) => { await click(page, 'ยาน้ำ'); }],
  ['new medicine, cream', `${ORD}&sheet=add&tab=new&name=ยาใหม่ทดสอบ`, async (page) => { await click(page, 'ครีม'); }],
  ['new medicine, wrong strength', `${ORD}&sheet=add&tab=new&name=ยาใหม่ทดสอบ`, async (page) => { await page.getByPlaceholder('เช่น 500').fill('abc'); }],
  ['new medicine, long name', `${ORD}&sheet=add&tab=new&name=${'ยาที่มีชื่อยาวมากๆ'.repeat(5)}`, async () => {}],
  ['new medicine, same name, kept as new', `${ORD}&sheet=add&tab=new&name=Simvastatin`, async (page) => { await click(page, 'เพิ่มเป็นยาใหม่'); }],
  ['unit sheet, box chosen', `${ORD}&sheet=unit`, async (page) => { await click(page, 'กล่อง'); }],
  ['unit sheet, house medicine', `${ORD}&sheet=unit&item=house:h1`, async () => {}],
  ['unit sheet, other kind', `${ORD}&sheet=unit&item=med:m3`, async () => {}],
  // receiving (M4 PR 11.5c): the screen of boards #67 / #75
  ['receive screen, normal (all prefilled)', RECV, async () => {}],
  ['receive screen, rest mode (typed line, new-medicine block)', RECV_REST, async () => {}],
  ['receive screen, short line (box with pills)', RECV, async (page) => { await page.getByRole('button', { name: /^ลดจำนวนที่ได้/ }).first().click(); }],
  ['receive screen, "ไม่รับแล้ว" chosen', RECV, async (page) => { await page.getByRole('button', { name: /^ลดจำนวนที่ได้/ }).first().click(); await click(page, 'ไม่รับแล้ว'); }],
  ['receive screen, price typed (line total, sum)', RECV, async (page) => { await page.getByLabel(/^ราคาต่อ/).first().fill('12.5'); }],
  ['receive screen, long price and long numbers', RECV, async (page) => { await page.getByLabel(/^ราคาต่อ/).first().fill('9'.repeat(30)); const plus = page.getByRole('button', { name: /^เพิ่มจำนวนที่ได้/ }).first(); for (let i = 0; i < 40; i += 1) await plus.click(); }],
  ['receive screen, expiry typed', RECV, async (page) => { await page.getByLabel(/^วันหมดอายุ/).first().fill('2027-01-15'); }],
  ['receive screen, error message (wrong price)', RECV, async (page) => { await page.getByLabel(/^ราคาต่อ/).first().fill('abc'); await click(page, 'ยืนยันรับของ'); }],
  ['receive screen, everything 0 (button faded)', RECV, async (page) => { for (const b of await page.getByRole('button', { name: /^ลดจำนวนที่ได้/ }).all()) while (await b.isEnabled()) await b.click(); }],
  ['receive screen, rest mode, short line', RECV_REST, async (page) => { await page.getByRole('button', { name: /^ลดจำนวนที่ได้/ }).first().click(); }],
  ['receive done (history, toast above the menu)', RECV, async (page) => { await click(page, 'ยืนยันรับของ'); }],
  ['receive done, typed medicine goes to the add-medicine page', RECV_REST, async (page) => { await click(page, 'ยืนยันรับของ'); }],
  ['"ไม่รอแล้ว" done (toast above the menu)', HIST, async (page) => { await click(page, /^ไม่รอแล้ว/); }],
];

// v3 price per shop (M4 PR 13): the sheet, new and existing, for a box, a cream and a house medicine. Same shape as ADD_SCENARIOS.
const PRICE_SCENARIOS = [
  ['price sheet, new price', '/n/meds/a4?demo=price', async (page) => { await page.getByRole('button', { name: 'ใส่ราคาที่ ร้านทดสอบ ค' }).click(); }],
  ['price sheet, new price typed (hint)', '/n/meds/a4?demo=price', async (page) => { await page.getByRole('button', { name: 'ใส่ราคาที่ ร้านทดสอบ ค' }).click(); await page.getByLabel('ราคาเป็นบาท').fill('99999999'); }],
  ['price sheet, existing price (delete button)', '/n/meds/a4?demo=price', async (page) => { await page.getByRole('button', { name: 'แก้ราคาที่ ร้านทดสอบ ก' }).click(); }],
  ['price sheet, cream', '/n/meds/a9?demo=price', async (page) => { await page.getByRole('button', { name: 'แก้ราคาที่ ร้านทดสอบ ก' }).click(); }],
  ['price saved (toast)', '/n/meds/a4?demo=price', async (page) => { await page.getByRole('button', { name: 'ใส่ราคาที่ ร้านทดสอบ ค' }).click(); await page.getByLabel('ราคาเป็นบาท').fill('300'); await page.getByRole('button', { name: 'บันทึกราคา', exact: true }).click(); }],
  ['house, price sheet', '/n/meds?demo=price&tab=house&item=h5', async (page) => { await page.getByRole('button', { name: 'ใส่ราคาที่ ร้านทดสอบ ข' }).click(); }],
];

// v3 settings (M4 PR 14): a tap on a chip (the chosen chip with its check icon, the hint under it) and on each font size (the whole app changes size).
const SETTINGS_SCENARIOS = [
  ['reminders, 60 days chosen', '/n/settings/reminders?demo=normal', async (page) => { await page.getByRole('button', { name: '60 วัน' }).click(); }],
  ['reminders, 30 days low stock chosen', '/n/settings/reminders?demo=normal', async (page) => { await page.getByRole('group', { name: 'ยาใกล้หมด', exact: true }).getByRole('button', { name: '30 วัน' }).click(); }],
  ['order, 90 days chosen', '/n/settings/order?demo=normal', async (page) => { await page.getByRole('button', { name: '90 วัน' }).click(); }],
  ['font, large chosen', '/n/settings/font?demo=normal', async (page) => { await page.getByRole('button', { name: /^ใหญ่/ }).click(); }],
  ['font, medium chosen', '/n/settings/font?demo=normal', async (page) => { await page.getByRole('button', { name: /^กลาง/ }).click(); }],
];

const chromePath = process.env.CHROMIUM_PATH
  ?? ['/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((p) => existsSync(p));

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('preview server did not start (run npm run build first)');
}

/** Returns a description of what sticks out sideways, or '' when the page fits. */
const measure = () => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  if (document.documentElement.scrollWidth > vw) out.push(`page scrollWidth ${document.documentElement.scrollWidth} > ${vw}`);
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5)) {
      // A scrolling strip inside the page is fine; only report things that make the page itself wider.
      let clipped = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if (o !== 'visible') { clipped = true; break; }
      }
      if (!clipped) out.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
  }
  return out.slice(0, 5).join('; ');
};

/** v3 pages only: text smaller than `minPx`, and enabled buttons / links shorter than 44px (v3 board value). */
const measureV3 = (minPx) => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.trim();
    const el = walker.currentNode.parentElement;
    if (!text || !el) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < minPx) out.push(`text "${text.slice(0, 20)}" ${size.toFixed(2)}px`);
  }
  for (const el of document.querySelectorAll('button:not([disabled]), a[href]')) {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.height < 43.5) out.push(`tap target ${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 20)}" ${Math.round(r.height)}px high`);
  }
  return out.slice(0, 5).join('; ');
};

/** Order page layout (M4 PR 11.3b-2b fix): (a) no button / link / tick box whose box overlaps another one (inside the open sheet when one is
 * open, else on the page; page content that scrolls under a fixed bar is not counted); (b) no button with the browser's own grey border; (c) the floating message does not touch any fixed bar and keeps
 * 8px above the one under it. A floating message is only there for 3 seconds, so scenarios that show one are measured at once. */
const measureLayout = () => {
  const out = [];
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const name = (el) => (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 24);
  const onFixed = (el) => {
    for (let p = el; p && p !== document.body; p = p.parentElement) if (['fixed', 'sticky'].includes(getComputedStyle(p).position)) return true; // the bottom menu is sticky
    return false;
  };
  const dialog = document.querySelector('[role=dialog]');
  const items = [...(dialog ?? document).querySelectorAll('button, a[href], input[type=checkbox]')].filter(shown);
  for (const b of items) {
    const cs = getComputedStyle(b);
    if (b.tagName === 'BUTTON' && parseFloat(cs.borderTopWidth) > 0 && ['outset', 'inset', 'ridge', 'groove'].includes(cs.borderTopStyle)) out.push(`browser border on "${name(b)}"`);
  }
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];
      if (a.contains(b) || b.contains(a)) continue;
      if (onFixed(a) !== onFixed(b)) continue; // page content scrolling under a fixed bar is normal; the end of the page is checked by measureEnd
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 2 && h > 2) out.push(`"${name(a)}" overlaps "${name(b)}" (${Math.round(w)}x${Math.round(h)})`);
    }
  }
  const toast = [...document.querySelectorAll('[role=status]')].find((el) => getComputedStyle(el).position === 'fixed');
  if (toast && !dialog) {
    const t = toast.getBoundingClientRect();
    for (const el of document.body.querySelectorAll('*')) {
      if (el === toast || !['fixed', 'sticky'].includes(getComputedStyle(el).position) || !shown(el)) continue;
      const r = el.getBoundingClientRect();
      const across = Math.min(t.right, r.right) - Math.max(t.left, r.left);
      if (across <= 0) continue;
      if (Math.min(t.bottom, r.bottom) - Math.max(t.top, r.top) > 0) out.push(`floating message touches a fixed bar (${String(el.className).slice(0, 30)})`);
      else if (r.top >= t.top && r.top - t.bottom < 7.5) out.push(`floating message only ${Math.round(r.top - t.bottom)}px above a fixed bar`);
    }
  }
  return out.slice(0, 5).join('; ');
};

/** Scrolled to the very end, the last thing in <main> must end above the highest fixed bar (nothing hides behind it). */
const measureEnd = () => {
  if (document.querySelector('[role=dialog]')) return '';
  window.scrollTo(0, document.documentElement.scrollHeight);
  const main = document.querySelector('main');
  const last = main?.lastElementChild;
  if (!last) return '';
  const bottom = last.getBoundingClientRect().bottom;
  let top = Infinity;
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (['fixed', 'sticky'].includes(cs.position) && r.width > 0 && r.height > 0 && r.height < window.innerHeight * 0.5 && el.tagName !== 'P') top = Math.min(top, r.top);
  }
  return bottom > top + 0.5 ? `last block ends at ${Math.round(bottom)}px, behind a bar starting at ${Math.round(top)}px` : '';
};

await waitForServer();
const browser = await chromium.launch({ executablePath: chromePath });
let problems = 0;
let checked = 0;

for (const width of WIDTHS) {
  for (const fs of SIZES) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, serviceWorkers: 'block' });
    await ctx.addInitScript((size) => window.localStorage.setItem('judya.fontsize', size), fs);
    const page = await ctx.newPage();

    const visit = async (route, label) => {
      await page.goto(`${BASE}#${route}`);
      await page.reload(); // hash change alone does not re-run the app; reload keeps the state in localStorage
      await page.waitForSelector('#root > *');
      const fsOnHtml = await page.evaluate(() => document.documentElement.dataset.fs);
      if (fsOnHtml !== fs) { console.log(`FAIL ${width}px fs=${fs} ${route}: data-fs is ${fsOnHtml}`); problems += 1; }
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} ${label} ${route}: ${bad}`); }
    };

    // 1b) v3 Home: all states, plus the text size and tap target checks (14px at "normal", 15px at the larger sizes)
    for (const r of V3_ROUTES) {
      await visit(r, 'v3');
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 ${r}: ${small}`); }
    }

    // 1c) v3 add-member page after typing (M4 PR 6a): a filled form, a wrong birth year, a 40-letter name with the same-name warning
    const typed = [
      ['filled', async () => { await page.fill('#mf-name', 'คุณยาย'); await page.getByRole('button', { name: 'ญาติ', exact: true }).click(); await page.fill('#mf-year', '2503'); }],
      ['wrong year', async () => { await page.fill('#mf-name', 'คุณยาย'); await page.getByRole('button', { name: 'ลูก', exact: true }).click(); await page.fill('#mf-year', '2399'); }],
      ['long name + wrong year', async () => { await page.fill('#mf-name', 'ก'.repeat(40)); await page.getByRole('button', { name: 'อื่นๆ', exact: true }).click(); await page.fill('#mf-year', '25'); }],
      ['self (switch on)', async () => { await page.fill('#mf-name', 'ตัวเอง'); await page.getByRole('button', { name: 'ตัวฉัน', exact: true }).click(); }],
    ];
    for (const [label, act] of typed) {
      await visit('/n/members/new?demo=nomember', 'v3');
      await act();
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 typed(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 typed(${label}): ${small}`); }
    }

    // 1d) v3 add-medicine page after pressing (M4 PR 6b)
    for (const [label, route, act] of ADD_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 add-med(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 add-med(${label}): ${small}`); }
    }

    // 1h) v3 edit medicine after pressing (M4 PR 8a)
    for (const [label, route, act] of EDIT_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 edit-med(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 edit-med(${label}): ${small}`); }
    }

    // 1i) v3 change how to take after pressing (M4 PR 8b)
    for (const [label, route, act] of DOSE_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 dose(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 dose(${label}): ${small}`); }
    }

    // 1f) v3 order draft after pressing (M4 PR 11.2)
    for (const [label, route, act] of ORDER_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 order(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 order(${label}): ${small}`); }
      const layout = await page.evaluate(measureLayout);
      checked += 1;
      if (layout) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 order layout(${label}): ${layout}`); }
      const end = await page.evaluate(measureEnd);
      checked += 1;
      if (end) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 order end(${label}): ${end}`); }
    }

    // 1j) v3 price per shop after pressing (M4 PR 13)
    for (const [label, route, act] of PRICE_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 price(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 price(${label}): ${small}`); }
    }

    // 1k) v3 members tab after pressing (M4 PR 9)
    for (const [label, route, act] of MEMBER_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 members(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 members(${label}): ${small}`); }
    }

    // 1l) v3 settings after pressing (M4 PR 14)
    for (const [label, route, act] of SETTINGS_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 settings(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 settings(${label}): ${small}`); }
    }

    // 1g) v3 shops page after pressing (M4 PR 11.3a)
    for (const [label, route, act] of SHOPS_SCENARIOS) {
      await visit(route, 'v3');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 shops(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 shops(${label}): ${small}`); }
    }

    // 1e) v3 "can't read the data" screen (M4 PR 7): corrupt judya.v3 on Home and on two other pages, then the start-over sheets
    await page.goto(`${BASE}#/`);
    await page.evaluate(() => window.localStorage.setItem('judya.v3', '{not json'));
    const problemScenarios = [
      ['home', '/', async () => {}],
      ['meds list', '/n/meds', async () => {}],
      ['data page', '/n/settings/data', async () => {}],
      ['start over, step 1', '/', async (pg) => { await pg.getByRole('button', { name: 'เริ่มใหม่', exact: true }).click(); }],
      ['start over, step 2', '/', async (pg) => { await pg.getByRole('button', { name: 'เริ่มใหม่', exact: true }).click(); await pg.getByRole('button', { name: 'ต่อไป', exact: true }).click(); }],
    ];
    for (const [label, route, act] of problemScenarios) {
      await visit(route, 'v3 problem');
      await act(page);
      const bad = await page.evaluate(measure);
      checked += 1;
      if (bad) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 problem(${label}): ${bad}`); }
      const small = await page.evaluate(measureV3, fs === 'n' ? 13.9 : 14.9);
      if (small) { problems += 1; console.log(`FAIL ${width}px fs=${fs} v3 problem(${label}): ${small}`); }
    }
    await page.evaluate(() => window.localStorage.removeItem('judya.v3'));

    await ctx.close();
  }
}

await browser.close();
stop();
console.log(`${checked} page checks, ${problems} problem(s)`);
process.exit(problems === 0 ? 0 : 1);
