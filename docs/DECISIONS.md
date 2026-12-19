# JudYa — decision log

Decisions Q1–Q12 are in `docs/BRIEF.md` section 7 and are not repeated here. This file records
decisions taken **while building**, and questions the BRIEF does not answer. Newest step last.

## M4 PR 7b — remove v2 (list written before anything was deleted)

Owner decision (after PR 7 and a pass on the S24): v2 cannot read v3 data and holds no real data, so v2 is deleted. No data is moved.
The leftover `judya.v2` / `judya.v2.prev` keys on the owner's phone are **left alone on purpose**; no code deletes them. The last
commit that still contains v2 is `e36c6d3` (`git show e36c6d3:src/domain/order.ts` brings any file back).

**How the list was made:** an import graph of `src/` (script, not by eye). Roots = every non-test file under a `v3/` folder, plus
`main.tsx`, `state/persist.ts` and `components/UpdateBar.tsx`. Anything a root reaches is kept. `App.tsx` is not a root (it mixes both).

**Kept, non-v3 files that v3 imports (proved by the graph):** `main.tsx`, `fonts.ts`, `visual.ts`, `router.ts`, `prefs/fontSize.ts`,
`state/persist.ts`, `state/backupFile.ts`, `components/UpdateBar.*`, `components/icons.tsx`, `domain/calc.ts` (types + date maths;
also holds the reference `compareShops` / `lineCost` and their 18 tests), `styles/tokens.css`, `styles/global.css`, `globals.d.ts`
(`__APP_VERSION__`, used by `UpdateBar`), `src/assets/visual/**`.

**Kept although no v3 file imports them yet (reused by the v3 order / settings pages, PR 11–14):**
- `domain/format.ts` (+ test): `formatPills`, `thaiDate*`. It only needs `calc.ts`; the LINE order text and the order lines print pill counts with it.
- `domain/shop.ts` (+ test): shop form check, `deliveryText`, `shopSub`. The v3 `shopSchema` is byte-for-byte the v2 one (checked with a diff), so the only edit is the type import (`./schema` → `./v3/schema`). Logic untouched. Used by the order page and "สั่งยาและร้านค้า" (PR 12 / 14).

**Deleted although they look reusable (and why):** `domain/order.ts` (`orderLines`, v2 `compareShops`), `orderMessage.ts`, `orderPage.ts`,
`price.ts`, `priceView.ts`, `suggest.ts`, `doctorSummary.ts`, `care.ts`. Every one is typed on the **v2 `Root`** (or v2 `Price` / `OrderLine`),
so keeping them would mean keeping the whole v2 `schema.ts`. M4-GAP rows 11–13 also change their rules (new `orders` table, `Price.date`,
"count only priced lines" instead of dropping a shop with a missing price), so they are rewritten against the v3 `Root` anyway.
Start from `git show e36c6d3:<path>`. The same goes for the v2 `SharePage` / `summaryImage.ts` (doctor summary, PR 9–10).

**Deleted (v2), 137 files:**
- Pages (30 files, `src/pages/*` outside `v3/`): Home, Today, Meds, MedDetail, AddMedicine, HousePages, Members, MemberDetail, MemberForm, Order, OrderMessageCard, Settings, Share, ShopsCard, Problem, NotFound, `doseView.ts` (+ their `.module.css`).
- Components (27 files): Avatar, BottomNav, Button, Card, ClearSampleDialog, ConfirmDialog, MedicineNameField, PageHeader, PriceSection, QuickAddMember, RestorePanel, SaveErrorBar, ScheduleEditor, StatusBadge, SubLine, `form.tsx`, `summaryImage.ts` (+ css).
- Domain (v2 data layer, 27 files): `schema`, `storage`, `actions`, `backup`, `care`, `doctorSummary`, `errorText`, `fixtures`, `house`, `houseForm`, `houseView`, `medView`, `medicine`, `memberView`, `order*`, `prep`, `price*`, `sample`, `schedule`, `scheduleForm`, `stock`, `suggest`, `today`.
- State (4): `DataContext`, `DraftContext`, `shareImages`, `useToday`.
- `App.module.css` (v2 shell only), `styles/v3theme.css` (moved to `:root`, step 2).
- Tests (42 files): every `App.*.test.tsx` that drives v2 (data, house, meds, members, order, ordersettings, prices, sample, screens, settings, share), all v2 domain tests and test-utils, `summaryImage.test`, `DataContext*.test`, `v3theme.test`.
- Rewritten, not deleted: `App.tsx`, `App.test.tsx`, `App.updatebar.test.tsx` (v3 only). The persistence unit test that lived in `App.data.test.tsx` moves to `state/persist.test.ts`.

**Outside `src/`:** `scripts/check-overflow.mjs` (v2 route list and the v2 sample-data scenario go; the v3 scenarios stay), `README.md`, `CLAUDE.md`.

**Unknown routes** go to v3 Home (no new screen, no new text). Old v2 links such as `#/meds` therefore land on Home.

**Result of the theme move (step 2).** The `.v3theme` values are now in `:root` of `tokens.css`; `v3theme.css`, its test and every `v3theme` class are gone.
Names that v2 also had took the **v3 value**: `--color-primary`, `-primary-pressed`, `-primary-ink`, `-primary-tint`, `--color-background`, `--color-border`,
`--color-band`, `--color-member-blue`, `--elevation-1`, `--touch-min` (48px → 44px). New names added: header cloud / spark, logo blue, period sun / dusk,
`--shadow-selected-ring`, `--fs` (+ `html[data-fs]` rules). Side effects outside the v3 page wrapper (they used to show the v2 value): the page behind the
wrapper (`body`), the toast (drawn in `<body>`) and the "new version" bar now use the v3 colours. The look of the 13 v3 pages is pixel-identical (see HANDOFF).
**Also removed as dead after v2 went:** 16 unused icons in `components/icons.tsx` and `avatarForIndex` in `visual.ts` (only v2 used them).
**v3 tests that seeded the literal key `judya.v2`** now seed a neutral foreign key (`old.app`, `old.app.prev`): they still prove v3 touches no other key, and no code names `judya.v2` any more.

## Step 3.1

### Open questions (BRIEF is silent — need an answer before the step that uses them)

| # | Question | Needed by | What was done meanwhile |
|---|---|---|---|
| O2 | Default text of `settings.orderTemplate` (variables `{ร้าน}` `{รายการ}`). BRIEF gives defaults for the three numbers only. | 3.3 | Default is an empty string. `buildOrderMessage` already appends the list when `{รายการ}` is missing, so an empty template still works. |
| O3 | Wording of the "page not found" screen for an unknown `#/...` route. | any time (low) | Shows the title "ไม่พบหน้านี้". |

### Decisions taken (no BRIEF rule existed; easy to change)

- **Versions** (latest at the time): React 18.3 (BRIEF says 18), Vite 8, TypeScript 7 strict
  (plus `noUncheckedIndexedAccess`, `noUnusedLocals`), Vitest 5 + jsdom + Testing Library, zod 4,
  vite-plugin-pwa 2. Node 22 in CI.
- **Base path** `/judya-app/` (repo name confirmed from the git remote; BRIEF 3.5 asked to confirm).
  Live URL: `https://monplaypark.github.io/judya-app/`.
- **Router**: hand-written hash router (`src/router.ts`, ~40 lines), not `react-router`.
- **`calc.ts`** is the reference code with types added and the same numbers. Things kept only because the
  18 reference tests need them, and replaced later per BRIEF section 4:
  - `compareShops` / `lineCost` (old `pharmacies` shape) → rewritten in 3.3 against the new `Shop` / `Price` model.
  - `EXPIRY_WARN_DAYS = 30` → becomes `settings.expiryWarnDays` (default 15) in 3.2.
  - `allergyHits` → kept, but the allergy button is hidden (Q12), no screen uses it yet.
  - Test ids were renamed to neutral `itemA` / `itemB`; no medicine names in tests.
- **Storage** (`storage.ts`): `loadRoot` never writes. Corrupt data or another data version is returned as such
  and left untouched; the UI (3.2) must offer the person a choice before anything is replaced.
  `saveRoot` = validate → write → read back → validate; on any failure the previous value is restored.
  `judya.v2.prev` (restore-from-backup safety copy, BRIEF 3.3) is **not** implemented — it belongs to step 3.2d.
- **Schema**: `birthYearBE` is accepted as any 4-digit number; the 2400..current-year rule is the `validate*`
  function of step 3.2. Dates use `z.iso.date()`, timestamps `z.iso.datetime({ offset: true })`.
- **Icons**: rendered from `assets/Logos/judya-appicon.svg` of Design System v2 (unmodified).
  `any` icons use the full tile; the maskable icon is the same art at 80% on a full `#006DF5` square.
  Manifest `theme_color` is `#1A73E8` as BRIEF 3.4 says (the icon tile itself is `#006DF5`).
- **Fonts**: `@fontsource/noto-sans-thai` per-weight CSS (400/500/600/700). Do not switch to the `thai-*.css`
  / `latin-*.css` files: they have no `unicode-range` and the Latin face can shadow Thai letters.
  Only `.woff2` files are precached.
- **Updates**: `registerType: 'prompt'`. A bar "มีเวอร์ชันใหม่ · โหลดใหม่" appears; the page reloads only when tapped.
- **CI**: pull requests run test + build; deploy runs only on `main` after both pass. Actions pinned to major versions.

## Step 3.2a-1

### Decided by the owner

| # | Question | Answer (17 ต.ค. 2569) |
|---|---|---|
| O1 | What fields does `Snapshot` (`from` / `to` of an event) contain? | Defined in BRIEF section 2. `Snapshot = { schedule?, name?, stockQty?, expiry?, note? }`, all optional, unknown keys rejected. `start`: `to={schedule}` only, no `from`. `adjust`: `from={schedule}`, `to={schedule}`, the two must differ. `edit`: `from`/`to` have the same keys, only changed fields, at least 1 field, each value must differ. `stop`/`resume`: no `from`/`to`. Implemented in `schema.ts` (`snapshotSchema`, `medEventSchema`) with tests. |

### Open questions (need an answer before the step named)

| # | Question | Needed by | What was done meanwhile |
|---|---|---|---|
| O4 | `stockNow` uses the **current** schedule for every day since `countedOn`. If a dose is adjusted (event `adjust`) after the count, the days before the adjustment are recomputed with the new dose, so the number is wrong. Options: (a) the adjust screen also asks for a new count (sets `countedOn` = adjust date), (b) the walk uses the schedule from the events history. This changes medicine numbers. | 3.2b (adjust-dose screen) | Nothing writes `adjust` yet. `stockNow` is correct as long as the schedule has not changed since the count. |
| O5 | Sample data lives in the same house as real data: `meta.isSample` is one flag for the whole house. When the owner adds a real member or medicine on top of the sample, "ลบข้อมูลตัวอย่าง" would delete the real data too. | 3.2b / 3.2c (first screen that adds data) | `loadSample` only runs on a blank house and `clearSample` only on a house flagged `isSample`. Every add/edit action written later **must clear `meta.isSample`** (or the screen must ask first). |

### Decisions taken (no BRIEF rule existed; easy to change)

- **`meta.isSample`** (optional boolean in `meta`): marks the whole house as the made-up sample set, so "delete sample" can remove
  everything in one step and can never run on real data. Chosen over a per-record flag because the sample is loaded only into a
  blank house (simplest). See O5 for the risk.
- **Sample set** (`domain/sample.ts`): members "สมาชิกตัวอย่าง ก/ข" (ข manages their own medicine), medicines "ยาตัวอย่าง ก/ข/ค/ง"
  (ก daily morning+evening, ข Mon/Wed/Fri, ค every 12 h for a 5-day course starting today, ง belongs to ข = self-managed),
  house medicines "ยาสามัญตัวอย่าง ก" (expires in 10 days = soon with the default 15) and "ข" (expires in 400 days).
  Dates follow today; stock counts are made up. `createdAt` uses the current time (`toISOString()`, ends with `Z`).
- **Stock walk** (`stock.ts`) replaces the old `stockWalk` for new code (old one is kept for its 18 tests). `daysLeft` returns
  `unknown` (no count / stopped), `ok {days, depletionDate}` (days from today to the first day that cannot be covered) or
  `enough` (a short course ends before the stock does, or more than 3650 days).
- **Stop / resume** (BRIEF "ช่วงที่หยุดยาไม่หัก"): `stockNow` / `daysLeft` / `isLowStock` take an optional `events` list; a `stop`
  event pauses deduction from its `effectiveOn` day (inclusive) until the next `resume` day (inclusive = deducting again).
  Without events nothing is paused.
- **Interval doses per day** = `24 / everyHours × pills` on every day of the course (`startDate` .. `startDate + days − 1`),
  whatever `firstTime` is. A late first dose on day 1 is not treated as a partial day.
- **`todayDoses`** returns a flat list already sorted (morning, noon, evening, bedtime; inside a slot before / with / after meal;
  interval doses last by clock time). Each item says its slot or time and meal timing, so the screen groups it (3.2a-2).
  Interval keys are `<assignmentId>:<HH:MM>`; times are `firstTime` + N hours, wrapping past midnight.
- **`expiryStatus`** got an optional third argument `warnDays`; the default 30 stays only so the 18 old tests pass. New code always
  passes `settings.expiryWarnDays`.
- **Load problems**: "ลองอีกครั้ง" loads again. "เริ่มใหม่" (not shown for `unavailable`: there is nothing to start over from when the
  browser blocks storage) asks for confirmation, copies the current text of `judya.v2` to `judya.v2.prev`, and only then writes a
  blank house; if either step fails the old text stays in `judya.v2`. An older `judya.v2.prev` is overwritten.
- **First launch** writes nothing: the blank house is held in memory until the first change is saved.
- **Failed save**: the screen keeps the old data (the change is not shown), a red bar says "บันทึกไม่ได้ ข้อมูลเดิมยังอยู่" with a
  retry button that re-applies the same change on the current data.
- **`navigator.storage.persist()`**: asked once per page load, skipped when already granted (BRIEF 3.2 also wants it after the first
  saved medicine, and a status in Settings — both later). No screen shows the result yet.
- **Home tab (temporary)**: the count "ยา M รายการ" is the number of medicines of members (assignments); house medicines are not
  counted in that sentence. Real home screen: 3.2a-2.
- **Tests**: no new libraries (no `user-event`); screen tests use `fireEvent`. `helpers.test-util.ts` holds test builders only.

## Step 3.2a-2

### Decided by the owner (18 ต.ค. 2569 "ตามที่แนะนำ")
1. The bell button is hidden (a web app cannot warn while closed; in M3 warnings are seen only when the app is open).
2. "ยาที่ต้องดูแล" includes members' medicines that are expired / expiring (with the owner's name), not only house medicines.
3. The home "ยาวันนี้" card shows the first 3 doses **not yet prepared**. All prepared = "จัดครบแล้ว"; nothing today = "วันนี้ไม่มียาที่ต้องจัด".

### Hidden because the page is not built yet (Q12) — show them when the page exists
- Home: add-medicine button (3.2b), order button "สั่งยา N รายการ" (3.3), "เปลี่ยนเกณฑ์" link (Settings, 3.2d), members "ดูทั้งหมด" link (3.2c).
- Home: member cards and care rows are not tappable (member page 3.2c, medicine/house pages 3.2b / 3.3).
- Top bell (owner decision 1; stays hidden for good unless the owner changes it).

### Decisions taken (BRIEF / board silent; easy to change)
- **Care list** (`domain/care.ts`): a medicine that is both low on stock and expiring appears in both groups, but the total count counts it once.
  Stock group order: members first (fewest days left first), then house medicines (smallest quantity first), because days and units cannot be compared.
  Member stock line shows the quantity at the start of today ("มี N เม็ด"); the order text of the board ("สั่ง 60 เม็ด") is not shown (no ordering yet).
- **Self-managed member with low stock** still shows "ใกล้หมด" on the member card (a warning is never hidden); otherwise it says "จัดยาเอง · เราดูแลสต๊อก".
- **Member card statuses**: ใกล้หมด / สต๊อกพอ / จัดยาเอง · เราดูแลสต๊อก / ยังไม่ใส่ยา (no active medicine) / ยังไม่ใส่จำนวนยา (no medicine has a stock count).
  If only some medicines have a count and none is low, it says "สต๊อกพอ" (only counted ones are judged).
  Gray member colour uses `--color-background` with a border (no gray tint token exists).
- **Interval medicine, no end ("ongoing")**: no "วันที่ X จาก Y" line (there is no start date in the data to count from).
- **Section title** for every-X-hours medicines is "ยาที่กินทุก ๆ ชั่วโมง" (the board's literal "X" looks like a placeholder).
- **Home preview row label** for an interval dose is its clock time (e.g. 08:00), not "เช้า".
- **Progress** on the today screen is always for everyone; the member filter only narrows the list. Filter chips exist only for members with doses today; an unknown `?who=` shows everyone.
- **Note "ไม่รวม … เพราะจัดยาเอง"** (from the board) lists self-managed members who have at least one active medicine.
- **Clock**: `DataProvider` / `App` take an optional `getToday` (tests only). Screens re-read today on visibility change, focus and every 60 s.
  A tap made after midnight but before the screen noticed is dropped (the screen refreshes), so a tick never lands on the wrong day.
- **Avatar initial**: first letter of the name, skipping Thai leading vowels (เ แ โ ใ ไ).

## Step 3.2a-3 (18 ต.ค. 2569) — fixes after the owner's S24 test
- **Tabs ยา / สมาชิก / ตั้งค่า** (no screen yet) used to open an empty page. Now: title + card "หน้านี้กำลังสร้าง" + button "กลับหน้าแรก"
  (chosen over hiding the tabs because the menu order is fixed by the board; remove the note when each page is built).
- **Home "ดูทั้งหมด (อีก N รายการ)"**: N counts only doses not yet prepared (before, it counted prepared ones too). Nothing left = just "ดูทั้งหมด".
- **Status word** ("จัดแล้ว" / "ยังไม่จัด") sits in a nowrap span with its "·": on a narrow screen the whole block moves to the next line.
- **"ถึงรอบซื้อเติมสต๊อก"** is a plain heading (no blue box) until the order page exists (3.3); then it may become a button again.
- **Member filter chips** are shown only when 2+ members have doses today; with 1 member `?who=` is ignored.

## Step 3.2b-1 (18 ต.ค. 2569) — functions that change medicine data (`src/domain/medicine.ts`, no screens)

### Decided by the owner (18 ต.ค. 2569 "ตามที่แนะนำ")
- **O4 (answered)**: adjust dose / stop / resume set the stock base automatically as `{ qty: amount before the change, countedOn: today }`;
  the owner does not recount. The effective date is always today in M3. A medicine without a count gets no count.
- **O5 (answered)**: `addPerson` and `addMedicine` refuse with `sample_present` while `meta.isSample` is true. They never clear the sample
  silently; screen 3.2b-2 asks the owner and calls `clearSample` first.
- **O6 (answered)**: renaming a medicine shared by several members renames it for all of them (one name). `editMedicine` returns `sharedWith`
  so the screen can warn.

### Decisions taken (BRIEF and the message were silent; easy to change)
- **Call shape**: `fn(root, …, ctx)` where `ctx = { today, nowIso, newId }` (`MedicineContext`). Extra inputs are one object
  (`adjustDose(root, id, { schedule, reason, note? }, ctx)`, `stopMedicine(root, id, { reason, note? }, ctx)`,
  `resumeMedicine(root, id, { note? }, ctx)`), not loose positional arguments, so `ctx` can always be last.
- **Result**: `{ ok: true, root, … }` or `{ ok: false, error }`. Every ok root is checked with `rootSchema` inside the function; a failure there
  returns `invalid_data` (should never happen; it means a bug or a bad `ctx`).
- **Name** is saved trimmed (2–60 characters, counted like the schema). Matching a shared medicine ignores outer spaces and letter case only (Q6).
- **Unit** is trimmed, must not be blank, and must equal the shared medicine's unit exactly. `unit_mismatch` is checked before `duplicate`.
- **Duplicate** means the same member and the same medicine that is still `active`. A stopped copy does not block adding it again.
- **Blank text**: a blank note in `addMedicine` is an error (`invalid_note`), same as a blank note in an edit patch (use `null` to remove).
  Event notes (adjust / stop / resume) may be left out or blank = no note; more than 200 characters = `invalid_note`. Assignment notes have no length limit (the schema has none).
- **Edit compares with what the person sees today**: `from.stockQty` is the amount today (`stockNow`, or the frozen count while stopped), not the old base.
  Typing the same number as today is "no change" (nothing written). A different number is a recount: `stock = { qty, countedOn: today }`.
  `stockQty: null` removes the count. A stopped medicine can be recounted; the count survives resume.
- **Shared rename events**: the edited member's event holds all changed fields; every other member using the medicine gets an `edit` event with the name only.
  `sharedWith` = number of assignments (active or stopped) using the medicine, returned on every ok edit.
- **Person colour** (`addPerson`): rotates blue, green, yellow, gray by how many members exist (the form has no colour choice yet). `insurance` is `{}`, no birth year.
- **Not checked** (not asked): editing / stopping a medicine of a removed member is allowed by the functions (screens do not reach them); an empty meal schedule
  (no slot) passes the schema, so the screen must not offer it; effective date is always `ctx.today`, no back-dating.

### Open question for the owner (does not block this step)
- None that touch the numbers. If unit editing is wanted later (`editMedicine` does not support it), the owner must decide what happens to prices and shared members.


## Step 3.2b-2 (18 ต.ค. 2569) — screens: all medicines, add medicine (3 steps), medicine detail

### Decided by the owner (18 ต.ค. 2569 "ตามที่แนะนำ")
1. No ready-made medicine list this round. The name field takes a "source" (`SuggestionSource`, `domain/suggest.ts`); today the source is the names already in the house (`houseSuggestions`), matched ignoring letter case and outer spaces, from 2 characters. Always a row "ใช้ชื่อ “…” ตามที่พิมพ์". A medicine list can be plugged in later without touching the field.
2. O4: adjust / stop / resume take effect today only. The date field is the words "วันนี้ (วันที่ …)", not editable; no recount question.
3. O5: while `meta.isSample` is true the first step shows the box "ต้องลบข้อมูลตัวอย่างก่อน" (cancel / "ลบตัวอย่างแล้วเริ่ม" which calls `clearSample`). `addPerson` / `addMedicine` are never called while it is a sample.
4. O6: renaming a medicine used by 2+ members asks first: "ยานี้ใช้อยู่ N คน การแก้ชื่อจะเปลี่ยนให้ทุกคน" (N counted from assignments before saving).
5. Empty house: step 1 has a simple add-member form (name, relation, switch "จัดยาทานเอง" -> `addPerson`). The full members page (3.2c) will replace it.

### Hidden because the page is not built yet (Q12) — show when the page exists
- Medicines: tab "ยาสามัญประจำบ้าน" and its add button (3.3). Detail: "ราคาตามร้าน" section (3.3), "แชร์ให้แพทย์" (3.4). Member page links (3.2c).
- The sentence "(ฟีเจอร์นี้กำลังจะมา)" about allergies is cut; picking the reason "แพ้ยา" only says "ถ้าแพ้ยานี้ ควรแจ้งแพทย์หรือเภสัชกร". The board's owner chip "ยาสามัญประจำบ้าน" in step 1 is not offered either.
- The bottom tab "ยา" is now the real page.

### Decisions taken (board / message silent; easy to change)
- Branch: worked on the session branch `ccr-d4f6ddc2-2t2963` (the task said "new branch"; the session instructions fix this one).
- Data layer: `addPerson`, `addMedicine`, `adjustDose`, `stopMedicine`, `resumeMedicine`, `editMedicine` on `DataContext` return `{ ok: true, … }` or `{ ok: false, error }`; a valid change that cannot be written returns `save_failed` and memory + disk stay as they were. These methods do not raise the global "บันทึกไม่ได้" bar (no retry of a stale change); the form shows the Thai reason and the person taps save again. ids: first 12 hex chars of `crypto.randomUUID()`.
- Error texts live in `domain/errorText.ts`; a test scans `medicine.ts` for every code so none is missed.
- Step 1 gate for the sample, not at the final save (otherwise the draft could point at sample members that get deleted). Deep link `#/meds/new` with a sample shows the same box.
- Step 1 preselects the owner when there is exactly one member (no risk of a wrong owner). `?member=` also preselects. Duplicate (same member already uses the medicine) stops at step 1 with the Thai text; the same text still shows if the save is refused.
- Step 2 shows amounts in the draft unit ("เม็ด" until step 3 changes it; a shared medicine uses its own unit). Step 2 has a frequency section (every day / every other day from today / pick days) that the board's AddSchedule did not have (it exists in the adjust form of the Med boards); one editor (`ScheduleEditor`) serves both.
- Dates when editing a schedule: a running "every other day" anchor and a course start date stay as they were if nothing but them would differ; any real change restarts from today.
- Unit has chips เม็ด แคปซูล ซอง มล. ขวด หลอด แผง กล่อง + own text; a medicine already in the house locks to its unit. Step 3 has no note field (not asked).
- Detail: "เหลืออยู่" shows the number (stockNow, or the frozen count while stopped) and "พอทาน N วัน (ถึง <last covered day>)"; 0 left = "หมดแล้ว"; N = 0 = "ไม่พอสำหรับวันนี้"; stock covers the whole short course = "พอทานตามวิธีกินที่ตั้งไว้". No count = "ไม่ได้ใส่จำนวนคงเหลือ". Texts of how it is taken include before/with/after meal in the detail, history and adjust form (the list row keeps the short board text).
- Stopped medicine: the "ปรับโดส" button is hidden (the function refuses it); "แก้ไขข้อมูลยา" and "กลับมาใช้ยานี้อีก" stay. Resume has no form (board: one tap).
- Edit form: leaving the count empty removes the count ("ไม่นับสต๊อก"); the number shown is today's number, typing it unchanged is "no change".
- List: badges are the warnings (expired, low, expiring); if none, "สต๊อกพอ" or "ไม่ได้ใส่จำนวน"; stopped rows show only "หยุดใช้แล้ว". "ยา N รายการ" counts active medicines. Members without medicines are listed with "ยังไม่มียา". The board's link "ไปที่ยาวันนี้" is kept.
- Page not found for a medicine of a removed member too.
- The draft of the add flow is in memory only (`DraftContext`); the list's "เพิ่มยา" button starts from an empty draft.

## Step 3.2d (18 ต.ค. 2569) — backup / restore, Settings page, storage promise

Done before 3.2c because the owner already enters real data that lives only in Chrome's localStorage.

### Hidden because the part is not built yet (Q12) — show in step 3.3
- Settings board section "ร้านค้า" (shop list + shop form + delete shop).
- Settings board section "ข้อความสั่งยาไปร้าน" (order template, tokens, preview).
- Home "เปลี่ยนเกณฑ์" link (the Settings page now exists, but it was not asked for in this step; add it when wanted).

### Extra proposals by the team lead (owner has not seen them on screen; easy to cut, each is small)
1. Settings: "เตือนยาใกล้หมด" (`settings.lowStockDays` 1–60, default 7). Same form as the expiry one; chips 3 / 7 / 14 / 30.
2. Home: one quiet line "ไม่ได้สำรองข้อมูลมา N วันแล้ว / ยังไม่เคยสำรองข้อมูล · สำรองข้อมูล" (link to `#/settings`). Plain text + icon, no pop-up. Cut = delete `BackupReminder` in `HomePage.tsx`.
3. Problem screen (corrupt / other version): button "นำกลับจากไฟล์สำรอง". The page already existed, so it only got the button (same `RestorePanel`). Not shown for "unavailable" (nothing could be written).

### Decisions taken (BRIEF / board / message silent; easy to change)
- **Board**: it has only the expiry section (− / + and chips 7 / 15 / 30 / 60, no text field), so "custom value" = the − / + buttons. The backup, restore and storage sections have no board; they use the same cards, chips, info boxes and buttons. The board's footer disclaimer "ข้อมูลตัวอย่างเพื่อดูหน้าจอ · ไม่ใช่คำแนะนำทางการแพทย์" is not on the Settings board, so it is not shown (this page does not talk about doses).
- **5 MB** = 5 × 1024 × 1024 bytes, counted in bytes of the file (a Thai letter = 3 bytes). A chosen file is checked by `File.size` before it is read.
- **Error codes**: a file that has no `version` key (or is not an object, e.g. `[]`, `42`) is `invalid`, not `wrong_version` (it does not claim to be another version). `wrong_version` = has `version` and it is not 2.
- **Summary "ยา M รายการ"** = every assignment (stopped included), also those of a removed member; members = not removed. If the owner wants removed members' medicines left out, change `summarizeRoot` only.
- **File** = the root as compact JSON (same text as stored) with `meta.lastBackupAt` = the time of the tap. The same time is saved in the app by `markBackedUp`, only after sharing / download succeeded. `meta.isSample` is kept if the house is the sample.
- **Share**: `navigator.share({ files })` only when `canShare({ files })` is true. Closing the sheet (`AbortError`) = nothing saved, text "ยกเลิกแล้ว ยังไม่ได้สำรอง". Any other share error = download instead. If the file was handed over but the date cannot be saved: an error says so, no "done" message.
- **Restore** copies the current text of `judya.v2` to `judya.v2.prev` (also when it is unreadable), saves, reads back; on any failure both keys return to what they were. The screen does not mention `.prev` (there is no screen to use it yet).
- **Storage promise**: asked on every app open until the browser has promised, and once more after the first medicine is saved (Chrome decides by its own rules, so a later ask can succeed). Settings shows ใช่ / ไม่ / ไม่รองรับ by reading `persisted()`; "ไม่" = not promised yet. The text never says the data is safe; even "ใช่" says clearing web data still removes it.
- **App version** at the bottom of Settings = `package.json` version + short git commit (`__APP_VERSION__`, set in `vite.config.ts`), so the owner can tell which build runs.
- **Saving settings** writes on every tap (no debounce); a refused or unsaved value never changes the number on screen and shows the reason under the chips.

### Note on the owner's example 6
`2026-11-01` is 14 days after `2026-10-18`, so it already shows as "อีก 14 วัน" with the default 15. The numbers are right and tested as written; the test also uses 7 (not listed), 13 (not listed), 14 and 30 (listed) to show the new value is used at once.

## Step 3.2c (18 ต.ค. 2569) — members: list, one member, add / edit form, take out / put back

### Hidden because the part is not built yet (Q12) — show when it exists
- Member page: "เพิ่มบันทึกแพ้ยา" button (the status "ยังไม่พบการแพ้ยา" and the text "ยังไม่ได้บันทึก — ถามแพทย์/เภสัชกรก่อนใช้ยาใหม่" stay), "สั่งยา" (3.3), "แชร์ให้แพทย์" and "สรุปพบแพทย์" (3.4). The quick-button grid has one button, "จัดยาวันนี้", at full width; go back to two columns when the others come.
- Home: there was no link to members, so none was changed. The home member cards and the "ดูทั้งหมด" link of the members card are still not tappable (left as in 3.2a-2). Add them if wanted.
- Medicines page: the member name is not a link to the member page (not asked).

### Decisions taken (board / message silent; easy to change)
- **Take out = only `removedAt`**. No event is written (events have no member-level type), so "events unchanged" holds. Checked every place that reads members: today, home care list and member cards, all medicines, medicine detail and the today filter chips already skip removed members; the tests prove it. No number code was touched.
- **Stock while a member is out**: nothing pauses. `stockNow` still counts the calendar days, so a member put back after 10 days shows 10 days of doses less than before. The owner's example (same `today` before and after) holds. If the owner wants the days out not deducted, that changes stock numbers: ask first.
- **Backup summary** counts medicines of removed members (as in example 3: 1 member, 3 medicines) and the backup reminder treats a house with only removed members as "has data" (their data is in the file, so it must be backed up).
- **Colour of a new member**: first colour that no member in the house uses; all four used = start again from blue (by member count). Removed members do not use a colour. The form pre-selects it.
- **Birth year** is typed as digits only (letters cannot be entered). The message shows after leaving the box or pressing save ("ใส่ปี พ.ศ. 4 หลัก ตั้งแต่ 2400 ถึง {ปีนี้}"); the save button stays on, pressing it with a wrong year only shows the message. The same rule (`checkBirthYear`) is used by the domain and the screen. Insurance max 60 characters (also the box limit).
- **A patch that changes nothing** in `editPerson` is ok (same root), not an error: saving an untouched form just goes back.
- **New member needs a relation** (same as the small form in add medicine): the save button says "เลือกว่าเป็นใครของเรา แล้วค่อยกดบันทึก". The name is the first reason shown.
- **Save failure** follows the existing methods: the data layer returns `save_failed`, the form stays and shows the red alert "บันทึกไม่ได้ ข้อมูลเดิมยังอยู่ …" (not the global bar with retry: a retry would run a stale change while the form is still open).
- **Sample data**: new / edit forms show the "ต้องลบข้อมูลตัวอย่างก่อน" box before the form (`ClearSampleDialog`, now shared with add medicine); "นำกลับ" with a sample also asks. Editing a sample member and agreeing deletes the sample, so that member is gone afterwards.
- **Card chips**: "ทานวันนี้ N ครั้ง" = rows of that member in "ยาวันนี้" (same `todayDoses`). Stock chip: ใกล้หมด N รายการ / สต๊อกพอ / ยังไม่ใส่ยา / ยังไม่ใส่จำนวนยา (same words as home). A self-managed member shows "จัดยาเอง · เราดูแลสต๊อก" in place of "ทานวันนี้" and still shows the stock chip, also when low.
- **Switch text** in the form: on = "ยาไม่อยู่ในรายการยาวันนี้ แต่แอพยังนับสต๊อกและเตือนเมื่อยาใกล้หมด" (the board says "เตือนให้สั่ง"; ordering does not exist yet).
- **Colour swatches** wrap to a second row at 360px (the board's own 4 x 72px also wrap at 390px); the chosen one has a tick and the colour name.
- **Remove box** uses the shared `ConfirmDialog` (danger button "นำออก" above "ยกเลิก") with the board's wording, not an inline box. It names the saved name, not unsaved typing.
- **Add-medicine step 1 `QuickAddMember`**: kept as the owner approved. It already calls `addPerson`, so it gets the same rules (name, relation, colour pick); it does not ask birth year or insurance.
- **Error text** `person_not_found` no longer says "ในขั้นแรก" (it is now also used on member pages). "ใช้อยู่ N คน" in add medicine still counts a removed member's medicine (it is the same medicine name).
- Removed `BlankPage` ("หน้านี้กำลังสร้าง"): every tab is a real page now.

## Step 3.3a (19 ต.ค. 2569) — house medicines and shops (no prices, no order page)

### Decided by the owner (19 ต.ค. 2569)
- The owner's phone has "เตือนใกล้หมด" set to 14 days by hand; the default in code stays **7** (`DEFAULT_SETTINGS.lowStockDays`, unchanged).
- Step 3.3b (not built here): the order page ticks only low items automatically; a regular medicine with unknown stock is shown but not ticked; the price of a regular medicine must ask "1 sell unit = how many medicine units". The data model already has `perSellUnit` and needed no change, so nothing here conflicts.
- The LINE message never contains a member's name (3.3b).

### Hidden because the part is not built yet (Q12) — show in step 3.3b
- House medicine edit page: "ราคาตามร้าน". Home / meds: any "สั่งยา" button or link. Settings: "ข้อความสั่งยาไปร้าน" and the order-days field.

### Decisions taken (BRIEF / board / message silent; easy to change)
- **Where the code lives**: the eight actions are in `domain/actions.ts` as asked (same shape as `medicine.ts`: `fn(root, …, ctx) → { ok, root } | { ok:false, error }`, checked with `rootSchema`); the pure checks are `domain/house.ts` (`validateHouseItem`, `cutHouseStock`) and `domain/shop.ts` (`validateShop`). `houseStatus` stayed in `stock.ts` (it already existed and matches the rules: out beats low, `qty <= lowAt`, no stock = untracked). Words: `HOUSE_STATUS_TEXT` = ไม่นับ / ปกติ / ใกล้หมด / หมดแล้ว.
- **Sample rule (O5)**: only the two *adds* (`addHouseItem`, `addShop`) refuse with `sample_present` and the screen asks before clearing. Editing, cutting, deleting or bringing back an item that is already in the sample is allowed, because it cannot mix real data into the sample (the house stays flagged as sample). The members functions are stricter; change here if the owner wants the same.
- **Cut over the stock**: `cutHouseStock` (pure) returns status `warn` and the very same item; the action turns it into the error `cut_over_stock`; the screen shows "ตัดไม่ได้ … จำนวนยังเท่าเดิม". The cut button stays enabled for that (only "no count" and "0 left" switch it off, with a sentence). The cut works on the **saved** quantity (shown as "เหลือในแอปตอนนี้ N"), saves at once, then puts the new number into the quantity box.
- **Numbers**: stock quantity and warn level accept any number >= 0 (the BRIEF has no upper limit and no whole-number rule for them); a cut must be a whole number >= 1. Names: house medicine 2–60, shop 2–40, both trimmed. Duplicate names are allowed for house medicines and shops (BRIEF has no rule).
- **Edit patch**: `null` takes a field away; taking `stock` away while `lowAt` stays is refused (`low_at_needs_stock`), the form sends `lowAt: null` together. A patch / form that changes nothing is ok and writes nothing.
- **Delete / bring back** = `removedAt` (hidden, never erased; its prices stay). As on the board, "นำกลับ" is offered on the page right after deleting, and `#/house/:id` of a hidden item shows the same card. There is **no list of deleted medicines** (see O7).
- **Shops**: deleting really deletes the shop and all prices with that shop (BRIEF section 2). The confirm box says so and, if prices exist, how many. Delivery shop needs a fee (0 = free); free-delivery limit is optional but > 0; a pick-up shop keeps no fee. Phone is trimmed.
- **Badges** on house rows can be several at once (like members' medicines): หมดอายุแล้ว, หมดแล้ว, ใกล้หมด, ใกล้หมดอายุ; none = สต๊อกพอ / ไม่ได้ใส่จำนวน. New badge kind `out` ("หมดแล้ว", danger colour + warning icon + word). The list line always shows the expiry date when there is one (the board showed it only when expired / soon).
- **Notices** at the top of the edit page use `settings.expiryWarnDays` (the board hard-coded 15).
- **Navigation**: tab = `#/meds?tab=house`; the bottom tab "ยา" also stays lit on `#/house/...`. After saving an add the form clears and shows "เพิ่ม X แล้ว" (as on the board); after saving an edit it says "บันทึกแล้ว".
- **Home**: "ยาที่ต้องดูแล" already included house medicines (care.ts); their rows are now links to the edit page. Rows of members' medicines are still not links.
- **Settings order**: the shops card sits after the two day settings and before backup (the board has no backup section).

### Open questions for the owner
| # | Question | Needed by | What was done meanwhile |
|---|---|---|---|
| O7 | Should there be a list "ยาสามัญที่ลบแล้ว" with "นำกลับ" (like members taken out)? The board only offers bring-back right after deleting. | any time (low) | Followed the board; the data is kept, `#/house/:id` still offers "นำกลับ". |
| O8 | Should editing / cutting a *sample* house medicine ask to delete the sample first (like members do)? | any time (low) | Allowed without asking, so the owner can try the sample. |

## Step 3.3b-1 (19 ต.ค. 2569) — order logic, prices, data layer, error texts (no screens)

### Decided by the owner (19 ต.ค. 2569)
- The price of a regular medicine must give "1 sell unit = how many medicine units" (`perSellUnit`), required.
- Order list: only items that are low are ticked by themselves; a regular medicine with unknown stock is shown but not ticked.
- The LINE message never has a member's name; the closing word of the default text is "ค่ะ"; the default low-stock warning stays 7.

### Decided by the team following the BRIEF ("ตามข้อเสนอของทีม") — easy to change
- **Files**: `domain/price.ts` (`validatePrice`), `domain/order.ts` (`orderLines`, `compareShops`), `domain/orderMessage.ts` (`DEFAULT_ORDER_TEMPLATE`, `orderLineText`, `buildOrderMessage`, plus `messageLines` which turns the ticked lines and the chosen shop's row into message lines), `targetDoses` in `domain/stock.ts`, `setPrice` / `deletePrice` / the two new settings in `domain/actions.ts`. Nothing of the old `compareShops` / `lineCost` / `purchasePlan` in `calc.ts` is changed or imported (its 18 tests are untouched).
- **Error codes**: `invalid_price`, `invalid_sell_unit`, `per_sell_unit_required`, `invalid_per_sell_unit` (price form, all wrong fields reported by `validatePrice`; `setPrice` returns the first in that order), `price_not_found` (deletePrice), `invalid_order_days` (7–90). Reused with their old Thai texts: `shop_not_found`, `medication_not_found`, `house_item_not_found`, `house_item_removed`, `sample_present`.
- **`setPrice` check order**: shop exists → medicine exists (house: exists and not deleted) → sample (only for a NEW price) → the field checks. Changing an existing price while the house is the sample is allowed (same idea as editing a sample item in 3.3a, O8). Setting the same values again returns the same root and the same id.
- **`deletePrice(root, priceId)`** deletes by price id (the screen has the id from the list). It also works for the price of a deleted house medicine.
- **Prices of deleted house medicines** stay untouched when the medicine is deleted and brought back; but `setPrice` refuses a deleted house medicine (also to change its old price).
- **`targetDoses`** (stock.ts) = sum of the real doses over `today … today+orderDays−1` with the same pause rule as `stockNow`; an assignment with `status: 'stopped'` gives 0. Not an average.
- **`orderLines`**: an assignment is skipped when its member or its medication does not exist (broken data) as well as when the member is taken out or the assignment is stopped. A house medicine without a stock count is never listed; "หมดแล้ว" (0 left) is listed. A line whose need is 0 (low, but the target is already covered) stays on the list with qty 0 and is not ticked. A regular line carries `assignmentIds` only — no member name.
- **`compareShops` input**: it takes the lines from `orderLines` (with the owner's changed `qty`) and itself ignores lines that are not ticked or have qty ≤ 0. Result: `{ rows, missing }`. `rows` = shops with every price, cheapest first (total rounded to the satang; same total → shop name, `localeCompare 'th'`). `missing` = every other shop with the keys it lacks (also a shop with no price at all). A row holds items total, shipping, total (shipping only counted when `includeShipping`), the priced lines (sell units, sell unit, per sell unit, price, cost) and `buyMore`. `buyMore` = free-over − items total, only for a delivery shop with fee > 0 and a free-over amount not reached yet; it does not depend on the shipping switch.
- **Money** is rounded to the satang at every line, at the items total, and at the final total. The free-delivery test uses the rounded items total (`>=`).
- **Sell units**: regular medicine `max(1, ceil(qty / perSellUnit − 1e-9))`; house medicine = qty.
- **Message**: a blank shop name counts as "no shop" (→ "ร้านยา"). The list is built in one pass over the template, so `$&`, `$1` or the text `{ร้าน}` inside a medicine or shop name stays as typed. The text of the bracket in a regular line is the bought pills (`sell units × perSellUnit`, shown with ½ like everywhere else). A house line without a shop uses the unit of its stock.
- **`orderTemplate`** is stored exactly as typed (no trim, no length limit; empty = default text is used when the message is built).
- **Old error test updated**: `errorText.test.ts` listed the exact settings codes; it now also lists `invalid_order_days`. No other old test was changed.

### Hidden / not built here (all screens are 3.3b-2)
Order page, price boxes, "ข้อความสั่งยาไปร้าน" and order-days fields in Settings, the list of deleted house medicines (O7), and 3.4.

## Step 3.3b-2 (19 ต.ค. 2569) — screens: prices per shop, order days + order message text, deleted house medicines

### Decided by the owner (19 ต.ค. 2569)
- A regular medicine's price must give "1 sell unit = how many medicine units" (required). O7 solved: there is a list "ยาสามัญที่ลบแล้ว" with "นำกลับ". O8: editing / cutting a sample house medicine without asking to clear the sample is fine. Closing word of the default text is "ค่ะ"; default low-stock warning stays 7.
- Everything else below: "ตามข้อเสนอของทีม" (board / BRIEF, easy to change).

### Opened in this step (were hidden)
- `MedDetail.tsx` and `HousePages.tsx`: section "ราคาตามร้าน" (one shared component `components/PriceSection.tsx`). `SettingsPage.tsx`: "จำนวนวันที่สั่งยา" and "ข้อความสั่งยาไปร้าน" (`OrderMessageCard.tsx`). `MedsPage.tsx` house tab: "ยาสามัญที่ลบแล้ว (N)".

### Still hidden (step 3.3b-3 and 3.4)
- The order page `#/order` and every "สั่งยา" button / link (home, member page, all medicines). A test checks no `a[href="#/order"]` and no "สั่งยา" link or button on 7 pages. "แชร์ให้แพทย์" and the allergy button (3.4).

### Decisions taken by the team
- **Price section**: shown on the medicine page only in the normal view (not while adjust / stop / edit is open, as the board's `showActions`); on the house page after the form and before "ลบยานี้"; not shown for a deleted house medicine (its page is the "ลบแล้ว" card).
- **Intro sentences** are cut down so they do not promise a comparison page that does not exist: medicine "ใส่ราคายานี้ของแต่ละร้าน", house "ใส่ราคาต่อ 1 หน่วยที่ร้านขาย" (the board adds "หน้าสั่งยาจะเทียบให้"). Add that back in 3.3b-3.
- **Delete a price**: the button "ลบราคานี้" is inside the open price form (as on the board), then a ConfirmDialog, then `deletePrice`. The row itself has one button (ใส่ราคา / แก้ไข).
- **Form**: the save button is always on; pressing it checks with `validatePrice` and shows every wrong box at once under the box (a message goes away when that box is typed in). Only a passing form calls `setPrice`. New price starts with sell unit "กล่อง" (board). Own sell unit max 12 letters (board). Numbers are not changed: 12.5 is stored and shown as 12.5; amounts are shown without thousands separators (฿1500).
- **Shared price sentence** counts assignments with `status: 'active'` of members who are not taken out (`priceSharedCount`), shown when N > 1.
- **Sample**: a NEW price with sample data asks (ClearSampleDialog); cancelling keeps the form as typed; changing an existing price never asks.
- **Order days**: same `DaysSetting` card (− / +, chips 7 14 30 60 90, applies at once). The − / + buttons stop at 7 and 90, so 6 / 91 can only come from code; the refusal is tested through `DataContext.setSettings`.
- **Order message card**: the box has its own "บันทึกข้อความ"; "ใช้ข้อความตั้งต้น" only fills the box (save is a second step, as asked). Extra (not asked, small): two buttons "ใส่ {ร้าน}" / "ใส่ {รายการ}" that insert at the cursor, because curly brackets are hard to type on a phone keyboard; a yellow note when the text has no {รายการ} (the list is then added at the end, as `buildOrderMessage` does). Stored: `''` only when the box is exactly empty or exactly `DEFAULT_ORDER_TEMPLATE`; a text of only spaces is stored as typed (the builder treats it as default). After saving an empty box the box shows the default text again.
- **Preview sample**: "ยาตัวอย่าง เอ" x 2 กล่อง with 30 เม็ด per กล่อง (so the line reads "(60 เม็ด)" as in the owner's example) and "ยาสามัญตัวอย่าง" x 1 ขวด; no member names anywhere.
- **Deleted house list**: folded by default, a button bar with `aria-expanded`; "นำกลับ" has the item name in its accessible name; the bar stays open while more remain. Its prices were never erased, so they come back with the item.
- **Old tests changed** (they only checked "this part is hidden"): `App.house.test.tsx` (price section now present; order-message card present), `App.meds.test.tsx` ("ราคาตามร้าน" no longer in the hidden list), `App.settings.test.tsx` (three "ไม่ต้องกดบันทึก" lines, the text box has its own save button, new headings). No other old test touched. No schema change, no new localStorage key.

## Step 3.3b-3 (19 ต.ค. 2569) — the order page `#/order` and the "สั่งยา" buttons

### Decided by the owner (19 ต.ค. 2569)
- +/−: one sell unit of the chosen shop (one pill when no shop has every price); house medicine one at a time, at least 1. The LINE text on this page is shown only (edited in Settings); buttons copy / open LINE / call. A regular medicine with unknown stock is shown but not ticked; only low items are ticked by themselves.

### Opened (were hidden)
- Home: button "สั่งยา N รายการ" (just "สั่งยา" when the order page lists nothing) inside the care card, always shown. Member page: quick buttons "จัดยาวันนี้" + "สั่งยา" in two columns (opens the whole-house order page). All medicines: a link "สั่งยา" above "ไปที่ยาวันนี้", under both tabs.
- Old tests turned around (only the "hidden" part): `App.ordersettings.test.tsx` (block "still hidden…" is now "the สั่งยา buttons and links"; `#/order` opens the page), `App.house.test.tsx` ("the order button and price sections stay hidden" -> link is there, price text still not in the list), `App.members.test.tsx` ("hides what is not built yet" no longer lists สั่งยา; new test for the link), `App.screens.test.tsx` (home "buttons … stay hidden" no longer lists สั่งยา).

### Decisions taken by the team (easy to change)
- **Order of the cards** follows the task, not the board: list -> comparison -> shops missing a price -> message -> buttons. (The board puts the message above the comparison; the message depends on the chosen shop, so it comes after it.)
- **The Medicines board has no order link**; it was put above "ไปที่ยาวันนี้" in the same style.
- **stepQty at quantity 0**: + gives the first sell unit (or 1 pill / 1 unit); − stays 0. The − button is switched off whenever − would not lower the number (0, or already one sell unit), so it never raises a quantity. Quantities are not capped.
- **perSellUnit** comes from the chosen row's lines only. A medicine that is not ticked (so not in the row) steps by 1 pill.
- **Small line** under a regular medicine with a chosen shop: "= 2 กล่อง (กล่องละ 60 เม็ด)". A house medicine's quantity shows the shop's sell unit when there is one.
- **Shop cards**: radio buttons; name, total (follows the switch), "รับเอง" / "ส่งถึงบ้าน", for delivery "ส่งฟรี" / "ค่าส่ง ฿40", "ซื้อเพิ่มอีก ฿200 ส่งฟรี" (not tied to the switch), "ถูกที่สุด" on the first row (also when it is the only one), "สั่งร้านนี้" on the chosen one. A pick-up shop has no fee line.
- **Chosen shop** is kept as `chosenId`; when that shop leaves the list the cheapest is used again (the id stays, so the shop returns if it comes back).
- **Copy note** belongs to the text that was copied and disappears when the message changes. No clipboard in the browser = the "copy failed" text.
- **Call button**: only when the chosen shop has a phone; spaces and hyphens removed, `+` kept. No "add phone" variant (the board has one; not asked).
- **Missing prices**: links go to `#/meds/<first assignment id>` (the price is shared by every user) or `#/house/<id>`.
- The page writes nothing (a test spies `setItem` / `removeItem` and compares keys and the stored text). Two icons added: copy, phone.

## Step 3.4 (20 ต.ค. 2569) — share the medicine summary to the doctor (`#/members/:id/share`)

### Decided by the owner (20 ต.ค. 2569)
- Content: member name as typed, every active medicine (name + how it is taken now), start day, last 3 dose changes (adjust / stop / resume, newest first; "edit" not counted), medicines stopped within 90 days (90 included), allergy status, date. Picture + text, made on the device. The allergy line is always "การแพ้ยา: แอพนี้ยังไม่มีข้อมูลการแพ้ยา — โปรดสอบถามผู้ป่วยหรือญาติ" (never "ไม่แพ้" / "ไม่มี" / "ไม่พบ"), on every picture; the line "จดโดยเจ้าของแอพ ไม่ใช่เวชระเบียน โปรดตรวจกับซองยาหรือใบสั่งยาจริง" ends every picture and the text.
- "สรุปพบแพทย์" and the add-allergy button stay hidden.

### Decisions taken by the team (easy to change)
- **Stopped medicine with no 'stop' event** (older data): left out of the stopped list; the day is not guessed.
- **Start day** = earliest 'start' event; **latest stop** = the stop event with the latest day (same day: the one written later). Events are sorted by day, ties by write order.
- **Pictures**: 1080x1920 PNG, text 48px (16px at 360px wide), Noto Sans Thai 400/600/700 loaded with `document.fonts.load` before drawing; colours read from the tokens (ink on white / tint header). Header (name, "สรุปยา · date", "หน้า i/n" if more than one), medicine blocks, footer (allergy box + disclaimer) on every picture.
- **Pagination** counts wrapped lines (+ half a line gap per block). Section headings ("ยาที่ใช้อยู่", "ยาที่หยุดใน 90 วันที่ผ่านมา") belong to the first block of their section and are **not repeated** on later pictures (each stopped block says "หยุด …", so it is clear).
- **Wrapping**: Thai dictionary words (`Intl.Segmenter`), letter clusters only for a word wider than a line; a lone ":" ")" "·" "/" stays with the word before, "(" and a number stay with the word after, and "หลังอาหาร / ก่อนอาหาร / พร้อมอาหาร / ก่อนนอน" are never cut.
- **Share**: `navigator.share({files, text})` when `canShare({files})`; closing the sheet = quiet "ยกเลิกการแชร์แล้ว"; any other failure or no support = one download per picture (`judya-summary-<date>-<i>.png`, 0.4 s apart so Chrome does not block them) + "บันทึกภาพไว้แล้ว เปิด LINE แล้วเลือกรูปจากเครื่อง".
- **No medicine at all** (neither active nor stopped within 90 days): only "ยังไม่มียาให้สรุป", no picture is made, no buttons.
- **Member page**: quick buttons are now three in a 2-column grid (the third sits on a second row).
- **Old test turned around**: `App.members.test.tsx` "hides what is not built yet: share to doctor, …" -> the share link is now checked present; the rest of that list (สรุปพบแพทย์, add allergy, เร็ว ๆ นี้) still hidden. No other old test changed.
- No schema change, no storage write, no network call; `downloadFile` / `isAbort` in `state/backupFile.ts` are now exported (no behaviour change).

## Step V1 (21 ต.ค. 2569) — visual refresh foundation (spec: `docs/design/visual-refresh-spec.md`)

### Open questions for the owner
| # | Question | What was done meanwhile |
|---|---|---|
| O4 | **Default font size.** The spec says "normal" = 93%, but 93% makes the 15px minimum (nav labels) 13.95px and the 16px lines 14.9px, below the 15px rule in CLAUDE.md (risk K4). Keep "กลาง" (100%) as the default, or accept "ปกติ" (93%)? | Default is **กลาง (m, 100%)** in `src/prefs/fontSize.ts` (`DEFAULT_FONT_SIZE`). One line to change. |
| O5 | **App size.** With all 48 SVG images in use the build is 1.19 MiB (1,246,210 bytes) against the 1 MB goal; the images add about 424 KB. Which number counts (whole `dist` folder, offline cache, or download size)? Options: minify the SVG files (svgo), drop the mascot from the offline cache, or accept. | Nothing is dropped. Today the images are not imported by any screen, so the build is still 823,618 bytes. The `.webp` files are kept (not imported, not in the build) as asked. |
| O6 | Spec lists member ring colours blue / green / yellow only; the data model has a 4th colour, gray. | No gray token invented. Ask before V4. |

### Decisions taken (easy to change)
- **Where things are**: `src/visual.ts` (typed image helper: `IconName`, `AvatarName`, `MascotPose` unions, `iconUrl` / `avatarUrl` / `mascotUrl`; points at `.svg`), `src/prefs/fontSize.ts` (logic + `useFontSize` hook), tokens in `src/styles/tokens.css`. `src/domain/**` and `src/state/**` untouched.
- **Font size**: `<html data-fs="n|m|l">` → html `font-size` 93% / 100% / 115% (percent, so the Android system font size still works). Existing text, spacing and radius tokens are now rem (1rem = 16px, identical at "กลาง"). `--touch-min` and `--button-h` stay in px so tap targets never drop below 48px. Stored under `judya.fontsize` (not `judya.v2`, not in the backup). Applied in `main.tsx` before the first render.
- **Screens are not changed**: component CSS that has fixed px sizes (icon boxes, row heights) does not scale with the font size yet; V2–V5 restyle them using the new tokens.
- **New token names** follow the existing `--color-*` / `--text-*` style, not the mockup's short names (`--card` = `--color-surface`, `--screen` = `--color-background`, `--ok` = `--color-success-ink`, and so on); only values that were missing were added.
- **Inputs ≥ 16px**: one rule `html body :is(input, textarea, select) { font-size: max(16px, 1rem) }` in `global.css`, so it also holds at "ปกติ" and for inputs added later.
- **user-select: none** on `button, nav, h1, h2, h3` only.
- **Overflow check**: `npm run check:overflow` (script `scripts/check-overflow.mjs`, `playwright-core`, needs a built `dist`). It is not part of `npm test` or CI because it needs Chromium.

## Step V2 (21 ต.ค. 2569) — home screen, mockup round 9

### Answered by the owner
- O6 (gray member ring): use the existing `--color-border-strong` (#80868B). No new token.
- Avatars: no field in the data. The n-th member in the list shows `avatar-0n` (wraps after 12). Nothing is stored. Note: if a member is removed, later members shift one avatar; the rule is easy to change (`avatarForIndex`).

### Decisions taken (easy to change)
- **Mockup source**: round 9 read from the PR #20 branch; where the spec and the mockup differ, the mockup wins.
- **Greeting**: kept "สวัสดีค่ะ" (the mockup says "สวัสดีตอนบ่ายค่ะ" for the sample time). A time-of-day greeting needs the clock and words for the other times; not decided.
- **Left out because the data or the brief does not cover it**: "ถัดไป 18:00 · เย็น" under "ยาวันนี้" (slots have no clock time); "พรุ่งนี้เริ่มจัดเช้า N รายการ" and "สั่ง 28 เม็ด" on the all-done screen; ticking a dose from home (the card still opens "ยาวันนี้").
- **Kept from before**: "ลองดูด้วยข้อมูลตัวอย่าง" button on the first-run screen (below the cards; the mockup has none, but it is the only way to load the sample), the sample banner and the backup reminder, "ดูทั้งหมด (อีก N รายการ)" text, "จัดแล้ว N จาก M" and "ยังไม่จัด" next to each dose (status needs words).
- **Care rows**: the day number is read back from `CareItem.right` (text built by `careItems`), never recomputed. Sort: expired first, then fewest days; house medicines counted in pieces and "หมดแล้ว" count as 0 days (most urgent). Row text: expired "เลิกใช้"; stock days "ยาจะหมดใน N วัน"; expiry "หมดอายุใน N วัน"; house stock "เหลือ N เม็ด". The old detail lines (expiry date, "มี 14 เม็ด", group banners, "เตือนก่อนหมดอายุ N วัน") are not in round 9 and are gone from home.
- **New links** (the mockup shows a chevron on every row): care rows open `#/meds/:id` (house: `#/house/:id`), member rows open `#/members/:id`, "ดูทั้งหมด N" opens `#/meds`, "เพิ่มยา" / "เพิ่มยาตัวแรก" open `#/meds/new` (form reset like on the medicines page). The mockup does not name these targets.
- **All-done member rows**: "ยา N รายการ · จัดครบวันนี้" plus chip "ครบ" (kept the count of medicines).
- **Card icons** follow the mockup: "ยาวันนี้" (today-meds), "ยาที่ต้องดูแล" (expiry-alert, not on the all-done screen), "ยาสามัญประจำบ้าน" (household-medicine), buttons (order, add-medicine). "สมาชิกในบ้าน" has no icon in the mockup, so none.
- **Tokens changed to round 9**: `--ring-size` 7.5rem to 6rem, `--text-ring-size/line` 34/38 to 28/32px; added `--mascot-hero` (100px) and `--mascot-done` (120px).

### Old UI tests whose expected text changed (all home screen, logic unchanged)
`App.test` (h1 on a blank house: "ยินดีต้อนรับค่ะ"); `App.data` (`EMPTY_TEXT`: "เริ่มที่ยาตัวแรก", 6 uses); `App.screens` (all done text; care card three groups to one list; expiry note removed; member rows text and links; "เพิ่มยา" now a link; blank house card); `App.sample` (all-done card); `App.house` (care rows of house medicines); `App.members` (care row numbers after putting a member back); `App.settings` (care row after changing the warn days); `App.ordersettings` (button says "สั่งยา" without the count).

## Owner's answers to O4 and O5 (21 ต.ค. 2569, after PR #19 was merged)
- **O4 default font size**: the owner chose **"ปกติ" (n, 93%)**. `DEFAULT_FONT_SIZE` is now `'n'`. Risk K4 accepted: the smallest text is about 14px (13.95px for the 15px nav labels). If older users find it hard to read, change the default back to `'m'` (one line in `src/prefs/fontSize.ts` and its test). `CLAUDE.md` now says "Smallest text 14px at the 'normal' font size (15px or more at 'medium')".
- **O5 app size**: the owner accepts the size if the SVG files are minified and the images look the same. To be done in V1b (not in V2).

### Font size card in Settings (done in the V2 PR; the rest of Settings stays for V5)
- Card "ขนาดตัวอักษร" is the first card on the settings page: 3 buttons (ปกติ / กลาง / ใหญ่, 48px tall, `aria-pressed`), a sample medicine line and the hint "ถ้าผู้สูงอายุใช้ร่วมด้วย แนะนำ กลาง หรือ ใหญ่" (no quotes around กลาง / ใหญ่, as the owner wrote it). Uses `useFontSize`; the choice is applied at once and stored under `judya.fontsize` only.
- The text "จัดการยา ไม่ใช่คำแนะนำทางการแพทย์" is not added here (V5).


## M4 PR 1 — schema v3, storage key, fixtures (28 ต.ค. 2569)
Everything is new code under `src/domain/v3/`. No v2 file, page, component or test was changed.

### Where the prompt and v2 differ (v2 name kept, as instructed)
- Root tables are `persons` and `events` (the prompt wrote "people" and did not list `events`). `events` stays: MedEvent needs a table.
- `Price` keeps the v2 field `price` (the prompt wrote `unitPrice`) and the `item` reference (`{kind:'med', medicationId}` or `{kind:'house', houseItemId}`). `perSellUnit` is now optional (v2: required); for house items it must be 1 when given. `Price` is `.strict()`, so `receipt` and photo fields are rejected.
- `OrderLine` keeps `unitPrice` (prompt name; there is no v2 order). `source.kind = 'assignment'` uses `assignmentId` as the prompt says (M4-GAP section 4 said `medicationId`).
- Settings keep the v2 fields `expiryWarnDays`, `orderTemplate`, `orderDays`; `fontSize` is new inside settings (in v2 it is the separate key `judya.fontsize`, not touched). `lowStockDays` now accepts any positive number up to 60 (v2: integer 1..60).
- Schedule shape copied from v2 as is (`meal` / `interval`); v3 does not import any v2 file, so v2 can be deleted later.
- Stop reasons: the 4 v2 reasons are used as is. **Waiting for the owner: check the final list against the board "MedDetailStop".** Adjust reasons: `doctor` | `self_or_other`.

### Decisions taken (easy to change)
- Relation list is `ตัวฉัน พ่อ แม่ คู่สมรส ลูก ญาติ อื่นๆ` exactly as the prompt wrote it ("อื่นๆ" without a space, unlike v2 "อื่น ๆ").
- "ตัวฉัน" at most once: counted among people **without** `removedAt`, so a removed "ตัวฉัน" does not block a new one. Not specified; say if removed people should count too.
- Birth year: 2400 up to (this year + 543), checked when the data is validated (uses the phone clock). Still optional, as in v2.
- Avatar names are `avatar-01` … `avatar-12` (the file names in `src/assets/visual/avatars`); a test compares the list with the files. The list is copied into the schema (not imported from `src/visual.ts`, which uses Vite-only code). `avatar` is required.
- `allergies` is required on Person (use `{status:'unknown'}` for a new member). Each listed item needs a non-empty drug and reaction.
- `coverage` is optional; `.strict()` rejects any other field. `company` only when `type = 'private'`.
- Medication keeps v2 `unit` as **optional** display text and `suggestionId`; the prompt did not say whether `unit` stays. Open: derive it from `kind` in a later PR or drop it.
- Kind and pack rule is loose: every kind may use `{type:'none'}`; tablet/capsule → strip or box; liquid → container in ml; cream → container in g; drops → any container; sachet → sachetBox; `other` → anything. Not checked: whether an Assignment's stock kind fits the medicine's kind (count/volume/tubes) — that needs two tables and is left to the PR that writes stock.
- Stock `count`: `strips` whole number ≥ 0, `loose` in 0.5 steps (like v2 pills). `volume`: `ml` 0..99999. `tubes`: `spare` whole number ≥ 0. Assignment `stock` stays nullable as in v2.
- `sideEffects` is on Assignment (max 500 characters), as the prompt says; M4-GAP Q6 asked about Medication.
- MedEvent: one strict object per type. start has `to` only; adjust needs `from` and `to` (different schedules); stop needs a reason; resume has nothing else. `note` (max 200) allowed on all. `edit` is rejected, and Snapshot holds only `schedule`.
- Order: no minimum or maximum number of lines (an order with zero lines is accepted). `unitPrice` may be 0 or missing. `leftover` is `waiting`, `dropped` or null.
- Settings: `lowStockDays` and `fontSize` have defaults (14 and `normal`) when missing from stored data, and `DEFAULT_SETTINGS_V3` carries the same values.
- Storage v3 is the v2 logic in a new file (`v3/storage.ts`); function names are the same (`loadRoot`, `saveRoot`, `startFresh`, `restoreRoot`) and live in the v3 module. Wrong-version here means anything but `version: 3`.
- Fixtures: `blankRootV3()` and `sampleRootV3()` in `v3/fixtures.ts`, fixed dates (2026-10-28), made-up names only. `sampleRootV3()` is separate from the v2 `sample.ts`.

### Not done in this PR (later PRs)
Backup file (`backup.ts`) for v3, the v3 version of `sample.ts` that follows "today", any UI, `judya.fontsize` handling.


## M4 PR 2 — stock / days left / weeks / refill logic (28 ต.ค. 2569)
New files under `src/domain/v3/`: `schedule.ts`, `stock.ts`, `stockText.ts` (+ test each, + `schemaStock.test.ts`). Only v3 file edited: `schema.ts` (rule (จ), below). v3 imports only the date helpers of `src/domain/calc.ts`; no v2 file, page, component or old test touched. No UI.

### Where the prompt and M4-GAP differ
- Weeks: the prompt says N = days / 7 **rounded to nearest**; M4-GAP section 5 / board DoseChangeWeeks said floor. The prompt is used (26 days → "ประมาณ 4 สัปดาห์", floor would give 3). Say if the board's floor is what you want.

### Decisions taken (easy to change)
- **Function signatures changed from v2**: `stockNow`, `daysLeft`, `isLowStock` now take the `Medication` (pack size is there): `daysLeft(assignment, medication, today, events)`. `targetDoses` does not need it.
- `stockUnits` returns `none | tubes | units | error` (a value, never a throw). `daysLeft` adds two statuses to v2's: `tubes` (with `opened`, `spare`) and `error` (with a Thai message). `stockNow` returns `null` for error data; `daysLeft` is where the error shows. `isLowStock` is false for error.
- A **stopped** assignment is `unknown` first, even for tubes (same as v2). So a stopped cream shows no spare tubes in `daysLeft`.
- `count` with strips but a pack without a strip size (`none`, and also `container`) is an error. Prompt only named `none`; `container` is the same case (no strip size) and `other` kind may carry it.
- **Schema rule (จ)** is a root-level refinement: each assignment is checked against its medication. An assignment whose `medicationId` is not in the list gets no stock issue from this rule (cross-reference checks are not part of it). The same helper `stockProblem` is used by `stockUnits`, so schema and logic agree. PR 1 fixtures already obey the rule; no fixture was changed.
- Not-daily means a **meal** schedule with `days.kind` of `alt` or `weekdays`. An interval schedule counts as daily (it has no days rule). "Any period" is read as: before **or** after a dose change (`unitFor(beforeSchedule, afterSchedule)`), so both sides use weeks if either is not daily.
- Texts (proposed, change freely): days left 0 for a daily medicine = "ไม่พอสำหรับวันนี้" (same as v2; the prompt only said "N วัน"); weeks mode at 0..14 days = "ไม่ถึง 2 สัปดาห์"; enough = "พอใช้ตลอดคอร์ส"; unknown = "ยังไม่ได้นับ" (both as the prompt wrote); tubes = "นับเป็นหลอด ไม่คำนวณวัน"; error = "ข้อมูลสต็อกไม่ตรงกับยา"; change text = "ก่อน → หลัง".
- `refillStock(assignment, medication, events, today, amount, newExpiry?)` also takes the medication (strip size). Result is `{ok:true, assignment} | {ok:false, error}`. After a count refill the total is written back as whole strips + loose (e.g. 34 pills of 10 = 3 strips + 4). With stock = null the amount is stored as entered. Adding 0 (or less) is an error. Adding a different kind than the stock holds (e.g. ml to a count stock) is an error. A **stopped** medicine can be refilled (the stop events are used for the quantity); status is not changed.
- Refill of tubes adds to `spare` and keeps `opened`; with no stock yet it starts at `opened: false`. No `countedOn` for tubes.
- Expiry: nearer date wins; one alone is used; none stays none (the `expiry` key is then absent).
- `openNewTube(assignment)`: only for tubes stock; spare 0 → error "ไม่มีหลอดสำรองให้เปิด".

### Waiting for the owner
- **Low-stock rule for cream / drops**: the design gives none, so `isLowStock` is always false for tubes. Decide what "ใกล้หมด" means for them (e.g. no spare tube left and the open one marked empty?).
- **Liquid dose limit**: the v3 schedule keeps v2's `pills` between 0.5 and 4. For a liquid that is ml per dose, so a 5 ml spoon cannot be written. Not changed here (schedule shape is PR 1 / owner's call). Decide the ml range for liquids before the add-medicine screen (PR 6).
- Weeks: nearest (prompt) or floor (M4-GAP)? See above.


## M4 PR 3 — backup / restore v3, cross-table checks, weeks rounding (29 ต.ค. 2569)
New: `src/domain/v3/backup.ts` (+ `backup.test.ts`, `schemaRefs.test.ts`). Edited v3 files: `schema.ts`, `stockText.ts` and the PR 1–2 tests that depended on them. v3 imports only the date helper `diffDays` from `src/domain/calc.ts` (the Thai-date helper is written again inside `backup.ts` as `bangkokDate`, so `src/domain/today.ts` is not imported). No v2 file, page, component or old v2 test touched. No UI.

### Changed from PR 2
- **Weeks now round down** (`Math.floor(days / 7)`), as the board DoseChangeWeeks says: 14 → "ไม่ถึง 2 สัปดาห์", 15 and 20 → "ประมาณ 2 สัปดาห์", 21 and 26 → "ประมาณ 3 สัปดาห์". This replaces the PR 2 choice (nearest) and closes the PR 2 question. Tests changed: `stockText.test.ts` (rounding test), `stock.test.ts` example 8 (26 days is now 3 weeks, was 4).

### Cross-table checks (root-level rule in `schema.ts`)
- Refused, with a message that names the table, the row id and the missing target (e.g. `assignments "a1": medicationId "x" is not in medications`): assignment → medication, person; event → assignment; price → shop, medication / house item; order → shop; order line (assignment / house) → assignment / house item. A `free` line is not checked.
- The same id twice in one table is refused (`persons: id "p1" is used more than once`), for all 8 tables. The same id in two different tables is fine.
- A removed person (`removedAt`) stays in `persons`, so it can still be referenced. Same for removed house items and stopped assignments.
- The PR 2 stock rule still skips a medication that is not found; the new rule catches that case first (one message only). The old PR 2 test about this was changed to expect the refusal.
- Fixtures of PR 1 already obey the rules; none was changed. Three storage tests used `shops: []` as a "different data" example; that now breaks references, so they use `prepLog: {}` instead.
- A refused file/data is `invalid` (backup) or `corrupt` (load); the screen shows the usual "file is damaged" message. The detailed message is for developers and tests, not for the owner.

### Backup file
- The file is the v3 root as JSON (`version: 3`), nothing around it, with `meta.lastBackupAt` stamped (same as v2). So a restored house differs from the original only in that stamp.
- **File name**: `judya-backup-YYYY-MM-DD-v3.json` (v2: `judya-backup-YYYY-MM-DD.json`), date = Thai date of `nowIso`.
- `summarizeBackup(text)` order: size (> 5 MB = `too_big`, counted in bytes) → JSON (`not_json`) → a `version` that is not 3 (`wrong_version`; v2, v4, even the text "3") → full schema (`invalid`, also when there is no `version` at all, or the JSON is `null` / a list).
- Summary = `{ members, medicines, houseItems, orders, text }`. Members and house medicines exclude removed ones; medicines (assignments) include stopped ones; orders include every status. Text: `สมาชิก 7 คน ยา 7 รายการ ยาสามัญ 2 รายการ ใบสั่ง 4 ใบ` (proposed, change freely).
- Restore = `summarizeBackup` then `restoreRoot` (PR 1; copies the old text to `judya.v3.prev` first). There is no other way to restore in this file. "No restore unless the owner confirms" is the screen's job (later PR); the functions here never write.
- `makeBackup` does not save the stamp into storage. `markBackedUp(root, nowIso)` returns a new root with `meta.lastBackupAt`; the screen should save it only after the file was really handed over, so the banner does not disappear when the user cancels.

### Home banner functions (no UI yet)
- `shouldShowNeverBackedUp(root)`: has medicines (at least 1 assignment, or at least 1 house medicine that is not removed) and no `lastBackupAt`. Written exactly as asked, so the **sample house also counts** (it has medicines and no stamp). Decide later if the sample should hide the banner (v2 did).
- `needsBackupWarning(root, today)` / `backupAge`: ported from v2, more than 14 days since `lastBackupAt` (Thai dates). Two changes from v2: it is false when the house has no medicines, and false when there was never a backup (that case is the function above, so the two do not overlap).
- **Waiting for the owner: keep the "more than 14 days" reminder or not?** Ported as a separate function so it can be dropped by deleting one function and one branch of `backupBanner`.
- `backupBanner(root, today)` returns one banner or null: never backed up → `{kind:'never', text:'ยังไม่ได้สำรองข้อมูล'}`; backed up but over 14 days → `{kind:'old', text:'ไม่ได้สำรองข้อมูลมา N วันแล้ว', daysAgo}`; otherwise null. Texts are proposed (the second is the v2 Home text).
- A backup date after `today` (phone clock moved back) gives no warning.


## M4 PR 4 — Home v3 (29 ต.ค. 2569)
New: `src/domain/v3/home.ts`, `homeDemo.ts` (+ tests), `src/pages/v3/HomeV3*.tsx|css`, `src/components/v3/ComingSoon`, `V3Nav`. Edited: `src/App.tsx` (route `#/n` only), `scripts/check-overflow.mjs`, docs. No v2 file and no earlier v3 file changed. Route `#/n` is rendered **outside** `DataProvider`, so it never reads `judya.v2`.

### Where the prompt, board and picture differ (prompt wins)
- Not copied from the picture: bell / profile icon, clock times (08:00), the "ตารางยา" card, the date in the picture. Date pill = today's Thai date, plain text like the board (not a button: it has no destination).
- **Colours**: the board and picture use navy headings (#013073) and a light band (#EAF3FF). Not in `tokens.css`, so tokens are used instead (ink headings, `--color-band`). Owner: add a navy token if the navy look matters.
- **Logo mark**: the repo has no JY-house mark. (Old note, closed in PR 4b: the real mark is now `public/icons/judya-mark.svg`.) Mascot = `mascot/wave.svg` (looks like the picture's character).
- **Shortcuts**: 3 tiles in the order given (สั่งซื้อยา, แชร์ให้แพทย์, รายการยา); the third is full width so no cell is empty. The board's 2x2 grid would leave a hole.
- **Dose keys** in `prepLog`: `<assignmentId>:<slot>` (morning/noon/evening/bedtime), as the PR 1 fixture (`a1:morning`). The interval key `<id>:HH:MM` is not shown by any v3 file; it follows v2. Owner: confirm.
- Ticks older than 14 days are dropped on each tick (v2 rule). Self-managed members are left out of today's doses (BRIEF: "ไม่ขึ้นยาวันนี้"); their chip says "จัดยาเอง".
- The "today" card title and the care rows are plain (the board links them to `#`): no destination yet. "ดูทั้งหมด N" is replaced by at most 3 rows + "และอีก N รายการ".
- Care order: expired, out, low, expiring; a medicine is listed once under its worst problem. Texts I set (board has the first, third, fourth): "ยาหมดอายุแล้ว N รายการ", **"ยาหมดแล้ว N รายการ"** (house medicine at 0), "ยาใกล้หมด N รายการ", "ยาใกล้หมดอายุ N รายการ". Chips: "เลิกใช้", "หมดแล้ว", days-left from `formatDaysLeft`, "เหลือ N หน่วย" (house), "N วัน" / "วันนี้" (expiry). Cream / drops are not warned about low stock (`isLowStock`), expiry still counts.
- Backup banner (`backupBanner()`) is the last warning, so a care warning shows first and the backup becomes part of "+N เรื่อง". The "มียาที่ต้องซื้อ" sub-line is the orange warning itself; no extra sub-line.
- Greeting sub-lines: S0/S1 "มาเริ่มจัดยากันเลย"; no dose today "วันนี้ไม่มียาที่ต้องจัด"; all ticked "จัดยาครบแล้ววันนี้" (green); else "วันนี้มี N รายการที่ต้องจัดยา". Member with no dose: "วันนี้ไม่มียาที่ต้องกิน" (board).
- **Interval medicines** (every N hours) have no meal period. Rows are placed by clock hour: 04–10 เช้า, 11–15 กลางวัน, 16–20 เย็น, 21–03 ก่อนนอน, with the text "ทุก N ชั่วโมง". Owner: confirm or choose another way.
- Dose unit word: medicine `unit` text if any, else by kind: เม็ด, แคปซูล, มล., ซอง; cream and drops "ครั้ง", other "หน่วย".
- Default member shown = first with doses today, else first not self-managed.
- Data that cannot be opened (corrupt, other version, blocked storage) shows one red sentence and nothing is overwritten (no recovery screen yet). A tick that cannot be saved shows "บันทึกไม่ได้ ข้อมูลเดิมยังอยู่ …" and the tick is not shown.
- Locked step 2 in S0 ("ต้องเพิ่มสมาชิกก่อน") is plain text, not a disabled button.
- Bottom nav: Home is current (not a link); the other 3 tabs are "เร็ว ๆ นี้". The nav is taller because of the badges.

### Demo mode
`#/n?demo=normal|alert|empty0|empty1|notoday|backup`: made-up house built in memory from the PR 1 fixtures, date fixed to 2026-10-28 (a Wednesday) so every state looks the same any day. No storage call of any kind (tests spy on every `Storage` method, `loadRoot`, `saveRoot`). Badge "โหมดตัวอย่าง ไม่บันทึกข้อมูล". No link to it from the normal screens.

### Waiting for the owner
Navy colour token · logo mark file · interval key and interval periods · "ดูทั้งหมด N" and row destinations (PR 5) · low-stock rule for cream / drops (from PR 2) · whether the sample house should hide the "never backed up" banner (PR 3).

## M4 PR 4b — brand swap: logo, mascot, app icon (30 ต.ค. 2569)

Small PR: images and one token only, no layout or logic change.

- **Mascot pose changed by the owner (30 ต.ค.):** from waving (`wave`) to holding a clipboard (`pharmacist-clipboard.svg`). Alt text is now "น้องเภสัชถือคลิปบอร์ด". `wave.svg` and the other 7 poses stay (v2 uses them).
- **Token:** `--color-navy: #013073` added to `tokens.css` (after `--color-border-strong`); no existing colour touched. Nothing uses it yet (the mark carries its own colour inside the SVG).
- **Files:** `public/icons/judya-mark.svg` (9,802 B), `src/assets/visual/mascot/pharmacist-clipboard.svg` (92,949 B, about 3x `wave.svg`; the app grew by about 64 KB). Both are copied byte for byte (`cmp`), no `<script>`, no external link (only the `xmlns` text), used only through `<img>`. `judya-appicon.svg` is kept.
- **Decided on my own:**
  1. The incoming file was named `judya-mark-1.svg` (its `<title>` says `judya-mark`); installed under the requested name `judya-mark.svg`.
  2. The mascot is imported in `HomeV3.tsx` directly (`?url`) instead of adding a pose to the typed list in `visual.ts` (outside this PR's file list).
  3. The old v2 test `visual.test.ts` counted 48 SVG files in the mascot / icon / avatar folders; changed to 49 (one number and the title). Needed because the mascot lives in the same folder as the others, as asked.
  4. Logo box stays 32px; the mark is wider than tall (1241x1100), so it shows about 30x27px inside it, not stretched.
  5. `theme-color` (`#1A73E8`) and manifest colours were not changed; the brief only asked for the token.
- **Open (closed by PR #28, merged):** the four app-icon PNGs (192, 512, maskable, apple-touch) were updated in PR #28. Original note: the four PNG app icons in `origin/assets-incoming` (`icon-192`, `icon-512`, `icon-maskable-512`, `apple-touch-icon`) are byte-identical (same SHA-256) to the ones already in `main` (the old white-bag-on-blue icon). So the home-screen icon did **not** change. The manifest already pointed at those paths with the right sizes, so it is unchanged. When the new PNGs arrive, copy them over the same four names; no code change needed. Only the browser-tab favicon is new (`judya-mark.svg`).

## M4 PR 4c — period icons from the locked board (30 ต.ค. 2569)

- **Root cause:** Home v3 reused the old line icons from `icons.tsx` (shared with v2) and coloured them with the warning colour (`--color-warning-ink`) per period. That did not match the locked board, and noon / evening looked like warnings.
- **Rule: the locked board is the spec; copy it as-is.** Do not redraw icons or tune shape, colour or stroke width. Only JSX attribute names change (`strokeWidth`, `strokeLinecap`, `style={{ flex: 'none' }}`). If something looks wrong (e.g. contrast), use the board first and report it to the owner. The board colours stay inside `PeriodIcons.tsx` (no tokens), commented "copied from HomeV3.dc.html (canvas v87)".
- **Files:** new `src/components/v3/PeriodIcons.tsx`; `icons.tsx` untouched (v2 uses it). Icon box is 32px wide, no background circle; row min-height unchanged (62px).
- **Greeting:** "สวัสดีค่ะ" uses `var(--color-navy)` (#013073). Contrast on the hero: 9.93:1 on `--color-band` (#d6e6fd), 9.84:1 on `--color-band-done` (#cdebd6).
- **For the owner to decide (not changed):** icon colours on the white card, from the board: blue #1A6FD6 4.90:1, orange-red #D9480F 4.30:1, navy #013073 12.56:1, yellow #F29900 only 2.25:1. The icon sits next to a text label, so it is not alone, but yellow is below the 3:1 usually wanted for graphics.
- **Decided on my own:** the check icon in the "no medicine today" row took its colour from `.rowIcon`; to keep it looking the same, a new class `.rowIconCheck` carries `--color-primary-ink`.

## M4 PR 4d — v3 theme sync (30 ต.ค. 2569)

- **Rule: v3 pages use `.v3theme` (`src/styles/v3theme.css`); `:root` of `tokens.css` (v2) is not changed until the switch at PR 7.** At PR 7: move the values of `.v3theme` to `:root` as the defaults, then delete `v3theme.css` and the `v3theme` classes. `src/styles/v3theme.test.ts` checks every colour of the board and that `:root` is still v2 (primary #1a73e8, background #f8f9fa).
- **Rule kept: the locked board is the spec** (colours, px sizes, spacing, radii copied as they are; nothing tuned by hand). The board file is `project/HomeV3.dc.html`. Where the board and a picture disagree, the board wins.
- **Text size:** v3 text is written as `calc(<px at normal> * var(--fs))`. `--fs` is 1 / 1.075 / 1.24 for n / m / l. Checked in `src/prefs/fontSize.ts`: n / m / l = ปกติ / กลาง / ใหญ่ = 93% / 100% / 115%, default n. The board's own factor is 0.93 / 1 / 1.15 on bigger px numbers (28 x 0.93 = 26); the owner's table is that result at "normal", so the numbers are the same.
- **(Replaced in PR 5a: v3 tap targets are 44px.)** Old note: tap target stayed 48px where the board says 44px (the "จัดแล้ว / รอจัด" button, member heading rows). CLAUDE.md and `check:overflow` require 48px. Width 88px as in the board.
- **Text under 14px:** the board has 13px at "normal" for the sub-line and the "เสร็จแล้ว" chip of the start card (14 x 0.93). The owner's table says secondary = 14/19, and CLAUDE.md says 14px minimum, so 14px is used there.
- **Band colour when all done:** the board keeps `--color-band` (#EAF3FF); only the headline turns green (`--color-success-ink`). The old v2 green band is gone from Home v3.
- **Header decoration without new elements:** the two clouds (the four sparkle strokes were removed in PR 5a) are drawn with `::before` / `::after` of the header (CSS only, from the right-bottom corner so they stay beside the mascot at 360px). No element was added to the JSX.
- **Outside the root:** `V3Nav` and `ComingSoon` render inside `.page`, so they get the theme. The "can't open the data" state of `HomeV3Page` had no root; it is now wrapped in `v3theme page`.
- **Not touched:** the demo bar, the save-error bar, the "และอีก N รายการ" line and the "เร็ว ๆ นี้" badge are not on the board; they keep their v2 rem sizes.
- Found but not changed (structure; needs the owner): see the PR description, section "พบแต่ไม่ได้แก้".

## M4 PR 5a — Home fixes + medicine list v3 (30 ต.ค. 2569)

- **Sparkle strokes removed** from the Home header (`.hero::after` deleted). They sat on top of the text on the owner's S24, and the board (v92) no longer has them. The pale-blue circle behind the mascot stays. `--color-header-spark` is left in `v3theme.css` unused (that file is add-only in this PR).
- **v3 tap target = 44px** (the board value), v2 stays 48px. Done with `--touch-min: 44px` inside `.v3theme` plus explicit `44px` on the Home rows that had 48px. 48px stays only where the board says 48px: the "สั่งยา" button of the care card (`.orderButton`, now written as `48px`), the full-width button of an empty state and "ล้างตัวกรอง" (the last two come with the medicine list). The board wins over CLAUDE.md when they differ; CLAUDE.md line updated.
- **Stale notes fixed:** "app icon unchanged / waiting for PNG" no longer true; the four PNGs are in the repo (PR #28).
- **V3Nav** takes `current: 'home' | 'meds'`; home and meds tabs are real `<a href>` (`#/n`, `#/n/meds`).
- **check:overflow:** the "too short button" limit is 43.5px for v3 pages only (routes starting with `#/n`, function `measureV3`); v2 pages keep 47.5px. Owner approved editing the script. The nav tab keeps `min-height: 52px` (board value).
- **Count:** 7 Home spots changed to 44px (the brief said 9, from an old report); the owner confirmed 7.

### PR 5a — medicine list v3: what was built and what was decided
- **Schema (owner chose A):** `houseItemSchema` got `kind: z.enum(MED_KINDS).optional()`. Old data without it still loads (test `schemaHouseKind.test.ts`); no kind = picture "other". Nothing else in `schema.ts` / `stock.ts` changed. `home.ts`: only `MONTHS` is now exported (short Thai month names).
- **Files:** `domain/v3/medsList.ts` (pure model), `medsListDemo.ts` (demo houses), `components/v3/KindIcon.tsx` (7 inline SVGs from the owner's text, no new file in `assets/visual`), `pages/v3/MedsListV3.tsx` + `.module.css` (view), `MedsListPage.tsx` (data and clock). `PeriodIcons` got an optional `size` (default 28, drawn at 20 here). `HomeV3Page` now exports `openRoot`, `useBangkokToday`, `Loaded` so the two pages share them.
- **Read only:** `#/n/meds` only calls `loadRoot`; demo links (`?demo=normal|nomember|nomeds|nohouse`, `&tab=house`, `&open=stopped|deleted`) call no storage at all. Today in demos = `DEMO_TODAY`.
- **Rules reused, not re-written:** days left / low stock = `daysLeft`, `isLowStock`, `formatDaysLeft`, `unitFor`; house status = `houseStatus`; expiry = `expiryStatus` with the settings (low <= 14 days, expiry <= 15 days). Cream / drops with tubes say "สำรอง N หลอด/ขวด" (no days).
- **Decided on my own (the board / brief does not say):**
  1. Own medicine that is expired: red chip "หมดอายุแล้ว" + line "หมดอายุ <date>"; days left = 0 gives red chip "หมด". An expired medicine is not counted by the order button.
  2. House item: expired beats out beats low beats expiring (same order as Home care card). The order button counts out + low only.
  3. Filter "ใกล้หมด" keeps low and out; "ใกล้หมดอายุ" keeps expiring and expired. Tab counts ignore the filter; member header counts only the matching rows. Members with no matching row are hidden.
  4. Stopped / deleted sections: sorted newest first; hidden while a filter or search is on. Stopped date = the latest `stop` event.
  5. "เหลือ" is put before days / weeks (`เหลือ 14 วัน`, `เหลือประมาณ 5 สัปดาห์`); "ไม่พอสำหรับวันนี้", "ยังไม่ได้นับ" are shown as they are.
  6. (Changed after review) Filter chips and the search button are hidden in the three empty states (no member / no own medicine / no house medicine), as the board says (`showChips` / `showSearchBtn` = not an empty state). "ไม่พบยาที่ตรงกัน" keeps both so the filter can be cleared. The two tabs stay in every state.
  6b. Home shortcut "รายการยา" is a real link to `#/n/meds` (same card, no badge); the other shortcuts stay coming-soon. Tab names on the list are 15px x `--fs`, line 22px (board).
  7. Deleted house section uses the existing `delete` icon (board gives none). Floating "เพิ่มยา" is a ComingSoon, so it shows the word "เร็ว ๆ นี้" inside the button.
  8. Period icons: one icon per period of the medicine (not only the first). Interval schedules say "ทุก N ชั่วโมง · 1 เม็ด".
  9. House kind picture = the owner's guess: 44px round #E4F0FE circle with the 28px SVG inside (the board uses a round photo that could not be fetched).
- **Row and member head are not pressable in 5a** (detail pages = PR 5b, member page does not exist). No arrow either.
- **check:overflow** now also visits 8 meds-list routes (real data, 4 demos, house tab, both folded sections open).

## M4 PR 5b — medicine detail v3 (30 ต.ค. 2569)

What was built: route `#/n/meds/:id` (outside DataProvider), `medActions.ts` (stop / resume, pure), `medDetail.ts` (screen model + refill preview), `houseDetail.ts` (house sheet), `Sheet` / `Toast` / `sheetParts` components, house-medicine sheets on the list, own-medicine rows are links, demo houses `cream | notdaily | stopped`.

### Owner's decisions (from the PR brief)
- `STOP_REASONS` = 5 (หมอสั่ง, แพ้ยา, ใช้ยาไม่ได้ / ผลข้างเคียง, ยาหมดไม่ซื้อต่อ, อื่น ๆ). Stored value keeps the old spelling; the screen text comes from `STOP_REASON_LABEL` (หมอสั่งหยุด, ..., อื่นๆ). Stop note: required for อื่น ๆ (schema refine, spaces only fails), optional "symptom" for แพ้ยา / ใช้ยาไม่ได้, none for the others. Nothing is written into `allergies` (PR 10).
- `RESUME_REASONS` = 4; `reason` is optional in the schema so old data and backups still pass; the screen always forces a choice.
- Refill and "open a new tube" reuse `refillStock` / `openNewTube`; no MedEvent. Stop / resume never touch stock, expiry or schedule.
- Creams / drops: big number "สำรอง N หลอด/ขวด", no days line, "ไม่ตัดสต็อกอัตโนมัติ".
- The "เร็ว ๆ นี้" badge is gone from the bottom menu.

### Decided on my own
1. **ComingSoon is now a pressable button for every use** (not only the two nav tabs): faded, `aria-disabled="true"`, no word inside; pressing shows the floating "เร็ว ๆ นี้" (role="status", 3 s). The brief said the other uses "keep the text as a floating message", so Home and list buttons lost their inline badge too. `badgeClassName` is still accepted and ignored (Home still passes it; the unused badge CSS classes in `HomeV3.module.css` are left, Home was not edited). Tests of Home / list / V3Nav / ComingSoon updated.
2. **Adjust reason text:** `doctor` = "เหตุผล: หมอสั่ง"; `self_or_other` = "เหตุผล: ปรับเองหรือไม่ใช่หมอสั่ง" (my guess, as the brief said).
3. **Days in the stock card:** "ประมาณ N วัน" for daily medicines (the board's text; `formatDaysLeft` itself says "N วัน", used unchanged in the refill summary "26 วัน → 41 วัน"). Weeks come from `formatDaysLeft` as is.
4. **Cream / drops chip:** เพียงพอ when spare > 0, ใกล้หมด when spare = 0 but a tube is open, หมด when nothing at all (the owner's rule). The list page still shows "ปกติ" for every tube medicine (`isLowStock` has no tube rule) — not changed, listed in HANDOFF.
5. **Medicine never counted (stock = null):** big text "ยังไม่ได้นับ", hint "ใส่จำนวนยาที่มีเมื่อเติมสต็อก", no chip, refill allowed (counting then starts from the amount added). Stopped + never counted: no hint.
6. **Stopped medicine quantity:** shown as of today with paused days skipped (`stockNow` on an "active copy"), chip / days / buttons hidden.
7. **Pack text:** "N กล่อง + N แผง + N เม็ด" only for box / strip / sachetBox packs (sachet box = "กล่อง"); a medicine with no pack shows only the big number. Zero left = "ไม่มียาเหลือ".
8. **Dose rows:** days text = ทุกวัน / วันเว้นวัน / เฉพาะวันจันทร์ พุธ ...; interval = one row "ทุก N ชั่วโมง" with "1 เม็ด · เริ่ม 08:00 น. · ต่อเนื่อง|N วัน". The interval row uses the noon icon.
9. **Drops wording:** "กำลังใช้ขวดที่เปิดอยู่ / ยังไม่ได้เปิดขวด" (the brief only gives the หลอด text).
10. **Refill sheet:** liquid = มล.; sachetBox = กล่อง + ซอง; no pack = one box. Typed values must be numbers (digits, optional decimals); `refillStock` decides everything else and its Thai error is shown under the boxes. Expiry sentence without any date: "ยาตัวนี้ยังไม่มีวันหมดอายุ ถ้าใส่วันที่ จะใช้วันที่ของกล่องใหม่".
11. **Date choice:** a label styled as a button with the browser's `<input type="date">` lying on it, invisible (tap opens the phone's picker); shows the Thai date after; "ล้าง" clears.
12. **House items do have an expiry field** (`houseItemSchema.expiry`), so the sheet always shows the "วันหมดอายุ" row ("ไม่ได้ระบุ" when empty) and the refill sheet always has the optional date. House refill adds to `stock.qty` (decimals allowed) and keeps the nearer expiry (`mergeExpiry`).
13. **House sheet status chip** uses `houseStatus` (ปกติ / ใกล้หมด / หมดแล้ว), not the expiry-first chip of the list row; expiry gets its own chip in the sheet. Kind names: ยาเม็ด, แคปซูล, ยาน้ำ, ครีม, ผงชงดื่ม (sachet), ยาหยอด, อื่นๆ.
14. **Header icon** of the detail page is the "nav-medicines" capsule (the list header has the logo, which the detail page must not have). Card icons: rx-medicine, prepare-meds, restock, history (existing files).
15. **Demo:** the VitaminD of dad now has a 3x10 box pack, 5 strips + 3 pills = 53 pills, expiry 2027-03-15, and all four event kinds; Brintellix (stopped) is stopped for แพ้ยา / ผื่นคัน with 10 pills left. Extra demo houses: `cream` (a9), `notdaily` (a10, Mon / Wed / Fri). The list demo `normal` keeps its 6 + 2 rows.
16. **Demo wording:** the banner says "โหมดตัวอย่าง ไม่บันทึกข้อมูล" (same as Home and list).
17. Test helper in `stock.test.ts` got a note on its `อื่น ๆ` stop event (the new schema rule).
18. Toast sits 84px above the bottom (over the menu on list pages); it is drawn in `<body>` with literal colours.


## M4 PR 6a — add member v3 + add-member buttons + cream chip fix (31 ต.ค. 2569)

What was built: route `#/n/members/new` (outside DataProvider; `MemberFormPage.tsx`, `MemberFormV3.tsx` = `MemberForm` (takes starting values, PR 9 will reuse it) + `MemberFormView`), `src/domain/v3/members.ts` (create member, birth year, colour, duplicate name, draft state), `tubeLevel` in `stock.ts` (one rule for cream / drops, used by the list and the detail page), real links for "เพิ่มสมาชิก".

### Decided on my own
1. **Colour:** first colour of `PERSON_COLORS` that no active member uses; when all four are used, `PERSON_COLORS[activeCount % 4]`. The Home / list demos hard-code their colours (no rule to copy), so this is new. Members taken out do not count.
2. **"ตัวฉัน":** limited to one active member (the schema already says so). Chip is disabled (faded) with the line "มี 'ตัวฉัน' แล้ว"; a taken-out "ตัวฉัน" does not block.
3. **Switch default:** on for "ตัวฉัน", off otherwise; follows the relation until the user touches the switch once.
4. **Birth year:** same rule and same clock as `personSchema` (`maxBirthYearBE` is now exported from `schema.ts`). The box keeps digits only (max 4). The error shows as soon as the text is not a valid year (also while typing the first digits).
5. **Same name:** compared without spaces and case, active members only; warning only.
6. **No insurance card, no "take out" button** (PR 10 / PR 9). New members have no `coverage`, `allergies = unknown`.
7. **Reason sentence** above the save button (also shown on a new page): "พิมพ์ชื่อและเลือกความสัมพันธ์ก่อน" / "พิมพ์ชื่อก่อน" / "เลือกความสัมพันธ์ก่อน" / "แก้ปีเกิดให้ถูกต้องก่อน" / "ชื่อยาวเกิน 40 ตัวอักษร". The save bar is `position: sticky` at the bottom of the page.
8. **After saving:** the sheet cannot be closed with the curtain or Esc. "เพิ่มยาให้ {ชื่อ}" is a ComingSoon until PR 6b (drawn with the tint style, because a faded label on solid blue was unreadable). "กลับหน้าหลัก" is a link to `#/n` (keeps `?demo=` only for Home's own demo names).
9. **Back arrow:** `history.back()` when `history.length > 1`, otherwise `#/n`.
10. **Demo names:** the page accepts the list demos (normal, nomember, nomeds, nohouse, cream ...) and Home's (empty0, empty1 ...). `&sheet=done` in a demo shows a made-up member ("คุณแม่"); on real data it is ignored.
11. **Home start card step 1 and the "+" cell of the members card** are links (`#/n/members/new` + `?demo=` in a demo); the step button uses the tint style (it used to be faded). The list's "no member" button is a link. Not linked: bottom-menu "สมาชิก" and "จัดการ" (PR 9).
12. **Cream / drops chip (list):** same rule as the detail page via `tubeLevel`: spare > 0 = ปกติ (detail: เพียงพอ), no spare but open = ใกล้หมด, none = หมด. Needs-order count, the "ใกล้หมด" filter and the order button include them; an expired one stays "หมดอายุแล้ว" and is not counted. `isLowStock` itself is unchanged, so Home's care card still does not treat tubes as low.
13. `defaultNewId` of `medActions.ts` is exported and used for the member id.

## M4 PR 6b — add medicine v3 + add-medicine buttons (31 ต.ค. 2569)

What was built: route `#/n/meds/new` (outside DataProvider, checked before `V3_MED_PATH`; `AddMedPage.tsx` = data and way back, `AddMedV3.tsx` = screen, `AddMedV3.module.css`), `src/domain/v3/addMedicine.ts` (every rule: suggestions, finders, form → Schedule / Pack / Stock, `addPersonalMedication`, `addHouseItem`, texts), schema additions (bottle pack, house item strength, dose size by kind), real links for "เพิ่มยา" in four places. The table "form → data" is the owner's (brief, section C) and was not changed.

### Differences from the brief and conflicts with the real code
1. **Branch name.** The session was told to work on `claude/m4-pr6b-add-medicine-tfyn1d`, not `m4/pr6b-add-medicine`; I used the first.
2. **Liquid dose rule vs "old data still passes".** Rule A3 (a liquid dose must be a multiple of 2.5, 2.5–100) makes the made-up data of PR 1 invalid: a liquid with a dose of 1 (`sampleRootV3` a3, and the Home demo `notoday`). I changed those two made-up doses to 5 ml. A saved `judya.v3` or a backup file that holds a liquid with a dose that is not a multiple of 2.5 will be refused by `rootSchema` from now on. Nothing real is in `judya.v3` yet (the main app still uses `judya.v2` until PR 7), so I kept the rule as written. The same rule also stops any non-liquid dose above 4 (as before).
3. **`stockText.ts` has no "แผง" word,** so nothing changed there. The word now comes from `packWord()` in `schema.ts` ('แผง' / 'กล่อง' for a sachet box / 'ขวด' for a bottle) and is used by the detail page's "1 ขวด + 3 เม็ด" line, the refill sheet's boxes, and the refill error of `stock.ts`.

### Decided on my own
1. **Cream / drops: "ขวด" is also a tube stock.** Choices are ไม่นับสต็อก / หลอด / ขวด for both; all three use `tubes` (N total → opened = N ≥ 1, spare = N − 1). Default: cream หลอด, drops ขวด. The house unit is หลอด or ขวด by choice (drops always ขวด).
2. **Existing medicine with pack `none`** (e.g. a tablet counted loose): the count boxes are one box "เม็ด", stock = `count{strips 0, loose}`. Cream / drops with pack none: tubes. Kind, strength and pack of a reused medicine are never changed; the form's kind switches to the old one when "เพิ่มให้ … ด้วย" is pressed.
3. **Match with a suggestion list open.** The "มีในบ้านแล้ว" card shows only when the suggestion list is closed (brief). If the only suggestion is exactly the typed name, the list is treated as closed, so typing a full name shows the card at once. The match is by name only (spaces and case ignored); a different strength with the same name is "the same medicine" until the user presses "ไม่ใช่ตัวเดียวกัน? เพิ่มเป็นยาใหม่". That choice is kept for that exact name only (change the name and it asks again).
4. **Count boxes** (all optional): whole numbers, except loose tablet / capsule pills (multiples of 0.5) and ml of a liquid (decimals). A text that is not a number, or a not-allowed fraction, shows a red message and stops saving. Sizes: whole numbers above 0, except ml per bottle (decimals) and the optional amount of a tube / bottle of cream or drops (decimals; if typed it must be above 0). Numbers above 99,999 are refused.
5. **Switching "ซื้อมาเป็นอะไร"** keeps the typed counts and clears the pack sizes; switching the kind resets stock and schedule and keeps the name.
6. **Total for a liquid in bottles** needs the ml per bottle; until it is typed, the red field and the yellow box say so and no total is shown. Liquid / pills "ไม่นับสต็อก" → pack none, stock null. House total in the smallest unit: pills (boxes × strips × pills + strips × pills + loose), ml, sachets, pieces, or tubes (N). House items never get `lowAt`.
7. **Dose screen.** Per-period card holds the meal chips (not for bedtime, not for cream / drops) and the stepper; the stepper's − and + are 48px and stop at the rules (tablet / capsule / other 0.5–4, sachet 1–4, liquid 2.5–100). The spoon buttons set the dose (not add to it). Liquid text uses plain decimals ("7.5 มล."); the "½" form is for pills only. The yellow box shows over 30 ml; the confirm sheet comes once, when saving.
8. **Interval first time** is a native time box (default 08:00); a course of days starts today. Frequency "วันเว้นวัน" anchors on today.
9. **Step indicator.** Passed steps are solid blue with the number (no tick), the current one has a ring and bold blue text, later ones are white with a grey ring (contrast ≥ 4.5:1). The list has `aria-label="ขั้นที่ N จาก M"` and `aria-current="step"`.
10. **Bottom bar:** reason sentence, main button, and a text button "ย้อนกลับ" on steps 2 and 3 (the header arrow does the same). On step 3 the grey reason is short ("กรอกช่องที่ขาดให้ครบ แล้วค่อยกดบันทึก"); the full sentence with the field name is in a yellow box under the cards. Selected period chips use the light-blue style (a solid blue chip hid the blue morning icon).
11. **Back / save in a demo.** A Home demo name (empty0, empty1 …) is carried to the nearest list demo when going on to the list (empty0 → nomember, empty1 → nomeds, others → normal); the member link keeps the original name. A member added in a demo is not in the add-medicine demo (each page builds its own demo house).
12. **"ดูยาเดิม"** opens `#/n/meds?tab=house&item=<id>` (the sheet of that house medicine), as in the brief.
13. **Expiry date** accepts any date (also in the past, which then shows as expired in the list), same as the refill sheets.
14. **Name rules** count characters, not bytes (2–60, trimmed). Strength: empty or a number above 0.

### Seen, not changed
- Home and the list write a liquid dose with `formatAmount`, so 7.5 ml reads "7½ มล." there (the form says "7.5 มล.").
- A cream with the stand-in dose 1 reads "… · 1 ครั้ง" on Home and the list (`unitWord` for cream), as the existing demo cream already did.
- The list's "ใกล้หมด" and Home's care card still do not treat tube medicines as low (unchanged since PR 6a).
- Allergy check when adding a medicine → PR 10. Edit medicine, dose adjustment → PR 8.

## M4 PR 6c — data and backup page v3 (31 ต.ค. 2569)

Page `#/n/settings/data` (`DataPage.tsx` owns data and clock, `DataV3.tsx` is the view, `src/domain/v3/dataPage.ts` holds the texts and the two actions). No board exists for it (owner's decision of 25 Oct): it uses the standard card, the v3 header with a back button, `Sheet`, `Toast` and `V3Nav`. `backup.ts`, `storage.ts` and the schema are not changed.

### Decided on my own
1. **Settings are not in the file and not overwritten.** `root.settings` (font size, warning days, order text, order days) is part of a v3 root and the schema needs it, so a backup file carries the *default* settings as a stand-in (`backupFileOf`), and a restore puts the *current* house's settings on top of the file's root (`restoreFromBackup`). Round trip therefore returns every table except `meta.lastBackupAt` and the settings of that phone. The font size shown on screen (`judya.fontsize`) is another key and is never touched. If the owner wants the settings inside the file after all, remove the two spots named above.
2. **When the stored data cannot be read** (corrupt, other version, storage blocked) the page shows the same one-line problem as the other v3 pages and offers neither back-up nor restore. The brief does not cover it. Restore would be the natural way out, but the way out for unreadable data (`startFresh`) belongs with the switch to v3 (PR 7). **Open question for the owner.**
3. **Home reminder.** Only the *first* warning of Home is shown in the header, so the backup reminder is a link only when it is first (it is the only warning for a house with no care problems). When a care warning comes first the reminder is counted in "+N เรื่อง" and the way in is the Settings tab. The link is underlined and 44px high.
4. **Settings tab** goes straight to this page (temporary, PR 14 makes it the list of 5 groups). The tab does not carry `?demo=` (same as the other two tabs).
5. **Demo.** `?demo=` takes Home names (`normal`, `backup` = never backed up …) and list names (`nomeds` …); `normal` means Home's, which has a backup date. Both main buttons stay on screen, faded, `aria-disabled`, and say "โหมดตัวอย่าง ใช้สำรองหรือนำกลับข้อมูลไม่ได้" when pressed; a yellow strip at the top says it too. Test links only in a demo: `&backup=old` (20 days, shows the 14-day warning), `&error=not_json|wrong_version|invalid|too_big|save_failed` (opens on that message), `&sheet=confirm` (the confirm sheet with a made-up file).
6. **Results.** Success and "cancelled" are floating messages (3 s); errors stay on screen (`role="alert"`) until the next try. "Cancelled" says "ยังไม่ได้สำรองข้อมูล เพราะปิดเมนูแชร์ก่อน" and does not touch the date. A file handed over but a date that could not be saved says so in red ("ส่งไฟล์สำรองออกไปแล้ว แต่บันทึกวันที่สำรองในแอปไม่ได้"). A download says where the file is. A file that cannot be read by the browser is shown as `not_json`.
7. **Confirm sheet** shows the file's summary and its backup date above the current summary, the sentence "จะแทนที่ข้อมูลปัจจุบันทั้งหมดด้วยข้อมูลในไฟล์นี้", a red confirm button and "ยกเลิก ไม่เปลี่ยนอะไร". Dark curtain / Esc = cancel. It says one copy of the old data is kept on the phone (`judya.v3.prev`, the latest one only); no button in the app uses that copy yet.
8. **Storage promise** is read when the page opens (`refreshPersistStatus`, no asking, no localStorage). ใช่ still says that clearing site data loses everything; ไม่ / ไม่รองรับ say to back up to a file regularly; before the answer arrives it says "กำลังตรวจ…".
9. **Old tests changed on purpose:** Home and list tests that expected the Settings tab to be "coming soon" now expect the link (3 real tabs).

### Seen, not changed
- The backup reminder is the only Home warning that is a link; care warnings are plain text (not asked).
- A restored file keeps its own `lastBackupAt` (the date the file was made), so after restoring, the status card shows that date.

## M4 PR 7 — the entry switches to v3 (31 ต.ค. 2569)

What was built: `#/` (and the empty app) opens v3 Home; v2 Home moved to `#/old`; every v3 page shows two buttons when `judya.v3` cannot be read; the "new version" bar is on v3 pages. `#/n/...` is kept as the main v3 address (no link rewritten).

### Routes
- `App.tsx`: `v3Screen(path)` returns the v3 page for `/`, `/n`, `/n/meds` ... or null. v3 pages stay **outside `DataProvider`**, so opening the app no longer reads or asks anything of `judya.v2` (before, `#/` mounted the v2 provider). `Screen` has `/old` instead of `/`. Unknown routes still reach v2 `NotFound`.
- v2 links to its Home now point to `#/old`: the bottom menu "หน้าแรก", the back arrows of Today and Members, and the back button of the order page. Nothing else in v2 changed.

### Unreadable data (corrupt / other version)
- `ProblemV3` (shared by Home, list, detail, add medicine, add member, data page; each used to print only a text). `Loaded` got `recoverable`: true for corrupt / wrong version, false when the browser blocks storage (then only the text, as in v2: nothing to start over from).
- **เริ่มใหม่**: sheet 1 "เริ่มใหม่?" -> button "ต่อไป" -> sheet 2 "ยืนยันอีกครั้ง" -> "เริ่มใหม่ ล้างข้อมูลเดิม" calls `startOver` = `startFresh` of `storage.ts` (copies the old text to `judya.v3.prev`, reads it back, only then writes a blank house; if the copy fails the old text stays and the reason is shown). Nothing is written before the second confirm.
- **กู้คืนจากไฟล์สำรอง**: the restore of PR 6c, not rewritten: the file picking / checking / confirm sheet moved out of `DataV3.tsx` into `restoreFlow.tsx` (`useRestoreFlow`, `RestoreSheet`) and both pages use it. The write is `restoreRoot` (old text -> `.prev`, save, read back, undo on failure) via `restoreUnreadable` in `dataPage.ts`. There is no current house, so the file's own settings stay (the file carries default settings, PR 6c item 1). The sheet shows no "current data" box.
- After either action the v3 frame (`V3Frame` in `App.tsx`, `RecoveryContext`) builds the page again (new key), so Home reads the new data. The data page's "ข้อมูลปัจจุบัน" sheet is unchanged (still shown there).
- Answers the open question of PR 6c item 2: restore and start over are offered on all v3 pages, including `#/n/settings/data`.

### PWA / cache (checked with a real Chromium: old build installed, new build "deployed", reopened)
- `start_url` and `scope` = `/judya-app/` (no hash), so a direct Chrome link or the home-screen icon opens `#/` = v3 Home. Not changed.
- Service worker is `registerType: 'prompt'`: after a deploy the **first open still shows the old build** (old v2 home, cached files) with the bar "มีเวอร์ชันใหม่ · โหลดใหม่"; it stays old on reopen until the bar is tapped (or every tab is closed). Tapping loads the new build, which opens v3 Home. This is the by-design behaviour (BRIEF 3.4) and was **kept**.
- **Fixed (necessary):** `UpdateBar` lived only in the v2 shell, so a person on v3 pages would never be told about a new version (and `#/` is v3 now). `V3Frame` renders it above every v3 page (v2 keeps its own, so there is one bar at a time).
- Not changed: `navigateFallback`, precache list, `cleanupOutdatedCaches`.

### Decided on my own
1. Old tests that opened the v2 Home at `#/` (or no hash) now open `#/old`; their expectations are the same. Two tests were turned around: "leaves the old home alone at #/" (now: `#/`, empty and `#/n` open v3 Home and never read `judya.v2`; `#/old` is v2) and the app-shell test (v2 shell at `#/old`).
2. Wording: title "เปิดข้อมูลไม่ได้"; the red line is the one the v3 pages already had ("อ่านข้อมูลที่เก็บไว้ไม่ได้ ข้อมูลเดิมยังอยู่ ไม่ได้ถูกลบหรือเขียนทับ"). "ลองอีกครั้ง" was not added (not asked).
3. `check:overflow`: `/old` replaces `/` in the v2 list, `/` is in the v3 list, the sample-data step starts at `#/old`, and the new screen (Home, list, data page, both start-over sheets) is measured with a corrupt `judya.v3`.
4. Not touched: theme (`v3theme`), "7½ มล.", v2 code, `judya.v2` (the new tests spy on every `localStorage` call and fail on any `judya.v2*` key).

### PR 7 fix — ask the browser to keep the data from v3 pages
- Problem: the only caller of `requestPersistence()` was the v2 `DataProvider`, which v3 pages no longer mount, so `judya.v3` was never asked to be persistent.
- `V3Frame` (`App.tsx`) calls `requestPersistence()` once in a `useEffect` when a v3 page opens (the function itself asks once per page load and not at all when `persisted()` is already true). The old function is reused, nothing rewritten. Demo pages also trigger it (harmless: it is about the app, not the data).
- Ask again, same rule as `DataContext.addMedicine` (BRIEF 3.2): in `LiveAdd` (`AddMedPage.tsx`), after `saveRoot` succeeds and the house had no medicine before, `requestPersistence(undefined, { again: true })`. "No medicine" here = no assignment **and** no house medicine (v2 counted only assignments; v3 has house medicines on the same page, so a first house medicine counts too).
- Failure is silent: `requestPersistence` catches everything and only sets its status; no message was added. The v2 keys are not read or written (tested).
- Tests: `PersistV3.test.tsx` (asks once on `#/`, `#/n`, `#/n/meds`, demo; not again when moving between pages; not when already promised; refused / failing / missing `navigator.storage` = page opens, no alert; first medicine asks again, second does not; a house that already has medicines does not; no `judya.v2*` call).

## M4 PR 11.1 — order data and rules, domain only (1 พ.ย. 2569)

Branch `m4-pr11-order`. No screen is touched (`pages/`, `components/`, `App.tsx`, `HomeV3.tsx` unchanged). New: `src/domain/v3/prices.ts`, `orderLines.ts`, `orderCompare.ts` (+ tests). Changed: `orderSchema` / `orderLineSchema` and the reference check in `schema.ts`, the order rows in `fixtures.ts`, and the tests that used the old order shape. `prices` / `shops` schemas, `isLowStock` and storage keys are not changed. Data version stays 3.

### Rules locked by the owner (built as given)
1. One order = one shop (compare, then pick one).
2. A medicine typed by hand (`free`) never has a price remembered; only regular and house medicines are (`prices.ts` takes no `free` item).
3. A shop with orders can be deleted; the order keeps `shopName` (name when the order was made).
4. Cancelling an order that was partly received keeps the stock already added.
5. The draft order lives in the page only; nothing is written to the root until "สั่งแล้ว".
6. Same medicine for several people: split by the `shares` that were ordered; the odd rest goes to the person short the most. Tubes / drop bottles fewer than people: one at a time to the person short the most; people who get none are named on the receiving sheet. *(Built in the receiving step, not in 11.1.)*
7. Medicine "อื่น ๆ" (kind `other`): stock is not updated automatically when received.
8. House medicine: the order unit must be the unit its stock is counted in.
9. A medicine never counted: counting starts from what is received, with a warning that it does not include what was there before.
10. Tubes: counted in tubes / bottles, received = `spare += qty`; ticked automatically when `tubeLevel` is `low` or `out`. This rule lives only in `orderLines.ts`; `isLowStock` is unchanged because Home and the list use it.
11. Old orders have no cap. A file with the older order shape is refused with a clear message (see below).
12. `qtyOrdered` / `qtyReceived` count **sell units** (e.g. 2 boxes); medicine units = `qty x perSellUnit`. `source.shares[].qty` is in **medicine units**.

### Schema (11.1)
- `source` is now `med { medicationId, shares[{ assignmentId, qty }] }` | `house` | `free`. `shares` has at least 1 entry, `qty` > 0, no assignment twice.
- Added to the order: `shopName` (required, 1–40), `shippingFee?` (>= 0; the fee at order time, so editing the shop later does not change history), `closedAt?`.
- Reference check: `medicationId` -> medications; every share's `assignmentId` -> assignments **and** that assignment must belong to the line's medication (an assignment whose own medicine is missing is reported once, by the assignment rule).
- The older shape (`source.kind = 'assignment'`) is refused; the error text says "the older 'assignment' order format is not supported". Nothing in the owner's phone uses it (orders were always `[]`).

### Compare rule (`orderCompare.ts`)
- A shop is compared on the lines it has a usable price for; the others are not counted and the row says **"ไม่รวม N รายการที่ยังไม่มีราคา"**. A typed (`free`) line is therefore "not counted" in every shop.
- Delivery: pick-up 0; delivery shop: fee, or 0 when items total >= `freeOver` (exactly equal = free). **"ซื้อเพิ่มอีก ฿N ส่งฟรี"** where N = `freeOver` - items total while that is positive (only for a shop with a fee > 0). The switch "รวม / ไม่รวมค่าส่ง" only changes `total`; `shipping` is always reported. Money is rounded to the satang.
- Units: a price in the same sell unit (same name, and the same `perSellUnit` when both are known) is used as it is, the newest first. Otherwise the newest price that can be converted: medicine units = `qtyOrdered x line.perSellUnit`, shop sell units = that / shop `perSellUnit`, **rounded up**, at least 1. If either count is unknown, no price. This matches v2 (`ceil(qty / perSellUnit)`); v2 had only one price per shop and medicine, so choosing between units is new.

### Decided on my own — please check
1. **Order's `shopId` is no longer checked against `shops`.** The owner allows deleting a shop that has orders; with the old check the whole file would be refused. `shopName` is the kept name. (The old test "order -> shop" was turned into "a deleted shop is fine".)
2. **House medicine and units:** its count per unit is always 1, so a price in another unit *cannot be converted* and counts as no price. v2 took any price of the shop whatever its unit; this is stricter, following rule "if it cannot be converted, no price".
3. **Order of shops with partly missing prices** (the owner did not say): shops with every line priced (cheapest total first), then shops missing some (fewer missing first, then cheaper), then shops with no price at all. Without this a shop with one cheap item would look cheapest.
4. **A shop with no price at all** is still a row (total 0, no delivery fee, "ไม่รวม N รายการ…") and sorts last, so the screen can say so.
5. **Upsert key** is (shop, item, trimmed sell unit) as asked; `perSellUnit` is not part of the key, so a second price with the same unit name but another count replaces the first (newest wins).
6. **Draft line start:** sell unit = unit of the newest remembered price of that medicine in any shop (`perSellUnit` from it), else the medicine's own unit (เม็ด, มล., หลอด …) with 1 per unit. `qtyOrdered` = need / `perSellUnit` rounded up.
7. **Unknown stock:** need = the whole target over `orderDays` (as v2). Tubes never counted: 1 tube, shown, not ticked. A line that is low but needs nothing (`orderDays` short) stays listed, unticked, with `shares: []` — the receiving / save step must rebuild shares before saving (the schema needs at least 1).
8. **Line quantity** = sum of all users' needs, not only the low ones (as v2); ticked only if some user is low.
9. **Name clash for typed medicines** compares with every medicine in the app and house medicines that are not removed, ignoring case and all spaces; the line is still made and `clash` tells the screen to offer the app's medicine.
10. Tests: 759 now (684 before).
11. **Free line: `perSellUnit` is optional and never filled in by the app** (`makeFreeLine` takes it as an option; given it must be a number > 0, else `invalid_per_sell_unit`; left out the line has none). `DraftLine.perSellUnit` is optional only for free lines; regular and house lines keep a number. Tests: 762.

### Still open for the owner
- Is the shop order in item 3 right, or should shops with missing prices be left out of the ranking?
- The compare screen needs an order for `free` lines when no shop is chosen yet — not decided here (11.2).

## M4 PR 11.2 — order draft page and the "add an item" sheet (1 พ.ย. 2569)

Branch `m4-pr11-order` (PR #39). First step with a screen: route `#/n/order` (test links only, not tied to any Home button — that is 11.6). New: `src/domain/v3/orderDraft.ts`, `orderDemo.ts`, `src/pages/v3/OrderPage.tsx`, `OrderV3.tsx`, `OrderSheets.tsx` (+ css, tests). Changed: `orderLines.ts` (manual line, typed kind / strength, tube start unit), `schema.ts` (free source), `Sheet.tsx` (two optional props), `App.tsx`, `scripts/check-overflow.mjs`. Data version stays 3; storage keys unchanged. **The page never writes storage** (it does not import `saveRoot`; tests spy on it, on `Storage.prototype.setItem/removeItem`, and scan the three source files). Normal mode only reads `judya.v3`; demo mode does not even read.

### Rules locked by the owner (built as given)
1. A medicine of the app: "สั่งเป็น" and "เม็ดต่อหน่วย" can be changed on the line, this order only (starts from the unit the app remembers, else the medicine's own unit). House medicine is locked to its stock unit.
2. Typed name that equals a medicine of the app: warning under the name + "ใช้ยาในระบบ" / "เพิ่มเป็นยาใหม่".
3. Reached only by the test link `#/n/order` (`?demo=normal|nolow|nomeds`); no Home button.
4. A typed (free) line keeps its kind and strength: optional fields of the free order source, so older data still passes. The kind field is called **`medKind`** (`kind` is already the tag of the source union).
5. "สั่งเป็น" by kind: tablet / capsule = กล่อง แผง ขวด + the pill; liquid = ขวด; cream = หลอด; sachet = กล่อง ซอง; drops = ขวด; other = typed.
6. Nothing is written; the draft lives in the page. 7. 11.3 parts are not drawn; the history (clock) button and "ดูข้อความสั่งยา" are `ComingSoon`.

### Domain added (all with tests)
- `makeManualLine` (reason `manual`, 1 sell unit, same unit / tube / house rules as 11.1); `orderCandidates` (the pick list: "เหลือ N วัน · name", "ไม่ทราบสต็อก · name", tubes "สำรอง N หลอด/ขวด", nearest to empty first, search with `normalizeName`); `sellUnitChoices`; `makeFreeLine` takes `medKind` / `strength` / `addToList`; `changeSellUnit` (new line, root untouched, house refused); `qtyText`, `stepLine`, `defaultPerSellUnit`, `asksPerSellUnit`.
- Tests: 828 now (762 before).

### Different from the board / decided on my own — please check
1. **Unit sheet "แก้หน่วยสั่ง" is my own small design** (the board has none): the pills of the kind, the count box when the unit is not the smallest one, the line "แก้เฉพาะใบนี้ ไม่เปลี่ยนข้อมูลยาในรายการยา", ตกลง / ยกเลิก. It opens by pressing the name of a medicine of the app (a small ">" shows it can be pressed). House and typed lines have no way into it.
2. **Empty states are mine** (not on the board): nothing running low = "ยังไม่มียาที่ใกล้หมด" + the add button; no medicine in the house at all, the pick tab says "ยังไม่มียาในรายการยา ถ้าจะสั่งยาที่ยังไม่มี ให้เลือกแท็บ "ยาใหม่"" (the board only has "all already in the list").
3. **Missing tokens** (no new colour was made): the low chip uses `--color-warning-tint` / `-ink` (board: #FDEFC8 / #6B4400); the grey chips use `--color-border` + `--color-hero-ink-muted` (board: #EEF1F5 / #3C4043 — the text colour exists, the background does not). The sheet curtain stays at the existing `.48` (board `.5`); no token for either.
4. **Sheet**: two optional props were added to the shared `Sheet` — `closeButton` (round 44px X) and `tall` (92% high instead of 88%). The sheets of PR 5b are unchanged.
5. **House medicines in the pick list**: only those whose stock is counted (the unit is the stock unit); a house medicine that is not counted is left out, because its unit is not known (open question below). Row text: "ยาสามัญ · เหลือ 2 แผง".
6. **Several people, one medicine**: one row; the days shown are the person who runs out first, and every member's name is listed ("เหลือ 2 วัน · A, B"). Tubes: the lowest spare.
7. **Search box** shows when the list has more than 6 medicines (the short list is 6, then "ดูเพิ่ม (N)").
8. **Unit words**: capsule's smallest unit is "แคปซูล" (the owner's list says "เม็ด" for tablet and capsule together); the count box reads "{small unit}ต่อ{unit}" (tablet เม็ด, capsule แคปซูล, liquid มล., sachet ซอง, other ชิ้น) and is hidden when the unit is the smallest one and for cream / drops. The kind grid uses the labels of the add-medicine page ("ผงชงดื่ม", not "ซอง"; "ยาเม็ด").
9. **Quantity text**: tablet / capsule / sachet / other show the count in the small unit as the big number when `perSellUnit` is known (and the unit is not the small one), with "= 2 กล่อง (60 เม็ด)"; liquid, cream, drops and house medicine show their own unit, no note.
10. **Unit change keeps the amount of medicine** (27 pills → box of 30 = 1 box); in the sheet the count box starts from the pack (strip, box, bottle, sachet box, liquid bottle) or is empty; a typed new medicine's count is never filled in.
11. **Fix in 11.1's start unit** (`startingUnitOf`): cream / drops started in the dose word "ครั้ง"; now หลอด / ขวด. A liquid with a ml pack starts as 1 bottle of that many ml (was: ml, 1 each). A remembered price still wins.
12. **Manual line shares** are what the people really need (empty when stock is enough); the save step (11.3) rebuilds them as for every line.
13. **Ask-later box** ("หลังได้ยามา ถามว่าจะเพิ่มเข้ารายการยาไหม") starts **ticked**, and is stored on the typed draft line (`addToList`). The quantity of a typed line must be a whole number ≥ 1; the add button stays off while the name is empty, the quantity is below 1, the name is a clash not yet answered, or the same typed name is already in the draft.
14. **Clash buttons**: "ใช้ยาในระบบ" adds the medicine of the app; "เพิ่มเป็นยาใหม่" keeps the typed name and unlocks the add button. When the medicine of the app is already in the draft, only "เพิ่มเป็นยาใหม่" is shown; for a house medicine that is not counted the text says it cannot be picked.
15. **Details**: − is disabled at 1; the bottom menu highlights Home (the order page is not a tab); strength unit text is the schema's `mg/5 ml`; the first view of a typed medicine has kind "ยาเม็ด" chosen (the kind is required, so one is always set).
16. The work was done on `m4-pr11-order` as the owner asked (the session's default branch was not used).

### Still open for the owner
- House medicines that are **not counted** cannot be ordered from the list (no unit). Should the page ask for a unit, or leave them out as now?
- Is "ผงชงดื่ม" / "ยาเม็ด" fine on the kind grid, or should it read "ซอง" / "เม็ด" as in your message?
- Is the ask-later box ticked at the start right?


## M4 PR 11.3a — shop form and the "ร้านค้า" page (2 พ.ย. 2569)

Branch `m4-pr11-order` (PR #39). First step that writes data: shops are added / edited / deleted in `judya.v3` through `saveRoot`. Route `#/n/shops` (link only; no button on Home or the order page; `?demo=normal|empty|long`, `&sheet=add`, `&sheet=edit&item=<id>`). New: `src/domain/v3/shops.ts`, `shopsDemo.ts`, `src/components/v3/ShopForm.tsx` (+css), `src/pages/v3/ShopsPage.tsx`, `ShopsV3.tsx` (+css) and tests. Changed: `App.tsx` (route), `scripts/check-overflow.mjs`. Schema, `shop.ts`, storage keys and the data version (3) are **not** changed, so older backup files still open.

### Rules locked by the owner (built as given)
1. No "free over N baht" on any screen (no box, no text, no "buy N more"). The `freeOver` field stays in schema and domain; editing a shop that has one keeps it (not shown, not lost).
2. Every shop charges a fee except "ไปรับเอง"; fee 0 is allowed (the shop always delivers free).
3. A shop can be deleted; old orders keep the name they were made under (`shopName`, 11.1).
4. No board for this form: designed on the style of the 11.2 sheets (tall sheet, round 44px X, 48px boxes, full-width blue main button, light-blue "ยกเลิก", the pressed tile like the kind grid).

### Decided on my own — please check
1. **Same name** (trimmed, upper/lower case ignored; spaces inside the name count) is refused with "มีร้านชื่อนี้แล้ว" under the name box; the shop being edited is skipped. A same name in another script or with different inner spacing is allowed.
2. **Delete = shop + its remembered prices in one new root.** Orders are not touched. The sheet says so before: "ใบสั่งเก่ายังเห็นชื่อร้าน แต่ราคาที่จำไว้ของร้านนี้จะถูกลบ". The test saves, wipes and restores the result from a backup file.
3. **Fee has at most 2 decimals** (satang); more is "invalid_fee". `shop.ts` allowed any decimals. The box takes only digits and one dot.
4. **Form layout:** opens as "ส่งถึงบ้าน" (as you asked), name box first, phone (`type=tel`), two tiles, fee box with "บาท" and the hint "ถ้าร้านส่งฟรีเสมอ ให้ใส่ 0". Save is grey only while the name is empty (the sentence "พิมพ์ชื่อร้านก่อน" says why); every other wrong value is shown under its box after pressing บันทึก (warning icon + words), and typing in a box clears that box's message. Name box has no `maxLength`, so a too-long name shows the message instead of being cut quietly.
5. **A failed save** (storage full, etc.): the page root and the form stay as they were, the red line "บันทึกไม่ได้ ข้อมูลเดิมยังอยู่ …" shows above the buttons, pressing again works.
6. **Switching "ส่งถึงบ้าน" → "ไปรับเอง" → back** inside one open form keeps the fee typed; saving as pick-up drops fee and `freeOver` for good (a pick-up shop keeps no fee).
7. **List line:** "เบอร์ · ส่งถึงบ้าน ค่าส่ง ฿40" / "ไปรับเอง"; a shop without a phone shows only the delivery words (v2 printed "ยังไม่ใส่เบอร์โทร"). Fee 0 prints "ค่าส่ง ฿0" so the list never says "free". Order is the order of adding.
8. **The form is one component** (`ShopForm`) that draws its own sheet and the delete question; the page decides what saving means (`onSave` / `onDelete` answer ok or the reason), so PR 14 can reuse it with its own page.
9. **Third demo `?demo=long`** (40-letter name, long phone, fee with satang) for the overflow check, beside `normal` and `empty`. The `normal` demo has one shop with a `freeOver` to prove it is never shown.
10. **Back button** goes to the page before, else Home (same as the add-member page). The history length is the only thing it looks at.
11. Tests: 877 now (828 before). JS 534.20 kB, gzip 149.62 kB (was 520.56 / 146.25).

### Missing tokens (no colour was made)
None. The delivery tiles use `--color-primary-tint` / `-ink` / `--color-primary` (the same as the kind grid of 11.2), errors use `--color-error-ink`, the delete button uses the existing `sheetStyles.danger` (`--color-error-ink` fill, white text).

### Still open for the owner
- Should the page be reachable from somewhere before PR 14 (settings)? Now it is a link only.
- A delete is allowed with no extra warning when orders still wait for that shop. Is the plain question enough, or should it say "มีใบสั่งที่ยังรอของจากร้านนี้"?


## M4 PR 11.3b-1 — order message, recipient, copy and LINE (2 พ.ย. 2569)

Branch `m4-pr11-order` (PR #39, draft). The message to the shop, the recipient (typed by the owner), and the "copy" / "LINE" buttons on `#/n/order`. **No order is saved**, no shop comparison and no "สั่งแล้วใช่ไหม" sheet (that is 11.3b-2). The only thing the page writes is the recipient (a setting) through `saveRoot`.

### Rules locked by the owner (built as given)
1. The message is a fixed shape kept in the code (`domain/v3/orderMessage.ts`). It does **not** read `settings.orderTemplate`. That field stays in the schema untouched (still `''` by default, data version still 3). The line "replace the default of orderTemplate" in the first brief was cancelled by the owner's later answer (ก), so nothing about `orderTemplate` changed.
2. Shape: `สั่งยาค่ะ`, blank line, `N) name strength qty unit pack size` per ticked line, blank line, then `ส่ง <address>` (delivery, only when there is an address) or `มารับเองค่ะ` (pick-up), blank line, then `<recipient name> <phone>` (only when there is a name or a phone). Empty parts are left out whole; no double space, no extra blank line. No member name, price or shop name.
3. Strength is the text the app keeps (`strengthText`, the same text as the lists: `500 mg`, `1%`, `1,000 IU`). Typed medicines follow the same rule as the others.
4. Delivery/pick-up comes from a switch; the mode adds the last block automatically (no placeholder). The switch is **TEMP** (marked in the code): 11.3b-2 replaces it with the choice of a shop.
5. LINE link is `https://line.me/R/msg/text/?` + `encodeURIComponent(text)` (line breaks are `%0A`). A long link only shows a warning, "ข้อความยาว LINE อาจตัดท้าย แนะนำใช้คัดลอกข้อความ"; the LINE button stays on and still opens LINE (owner's rule). The limit is the constant `LINE_LINK_WARN_LENGTH = 8000` (length of the finished, encoded link) — **a guess, not a number published by LINE; it must be tried on a real phone.**
6. The recipient is three optional settings, `recipientAddress` (≤300), `recipientName` (≤60), `recipientPhone` (≤20, digits, `+`, `-`, spaces), trimmed before saving; an empty one is not stored. Not tied to any member. Data version stays 3 (settings is not strict and the fields are optional, so old data and old backup files load as before).
7. **The recipient is not in the backup file** (rule of PR 6c: settings are not in a backup file and a restore keeps the settings of the device). So a new device needs the recipient typed again. There is **no** note about it on the data page (the owner cancelled that line) and the "round-trip in the backup file" idea was cancelled. Tests: (a) the file the app hands over has none of the three fields; (b) restoring from a file never changes the recipient of the device, even if a hand-made file carries other values; (c) an old backup file restores as before.

### Decided on my own — please check
1. **`buildOrderMessage(items, mode, recipient)` takes ready items**, not draft lines. `messageItems(root, lines)` makes the items from the ticked lines (quantity above 0). It reads only medicines and house medicines — never `persons` — so a member's name cannot come in. (This answers the "shares" question: no `shares` are needed, the order source is not changed.)
2. **Pack size** = the count in one sell unit + the small unit, e.g. `2 กล่อง 30 ซอง`, `1 ขวด 60 มล.`. It is left out when: the count is not known (typed medicine without it), the sell unit is already the small unit (`10 เม็ด`), cream / drops (counted by the tube), and house medicines (ordered in the unit of their stock). For a medicine of the app the small unit is the medicine's own unit word; for a typed one it is the unit of the kind chosen.
3. **Cream example:** the brief wrote `ยาครีมตัวอย่าง 25g 1 หลอด`. The strength text is built like everywhere else in the app, with a space: `25 g`. I did not special-case "g".
4. **Skip button in the "ข้อมูลผู้รับยังไม่ครบ" sheet (owner's rule):** all boxes empty → "ส่งโดยไม่ใส่ผู้รับ"; something typed → "ส่งเท่าที่กรอกไว้". It sends what is typed in the boxes now (missing parts are left out by the message rules; pick-up still says `มารับเองค่ะ`). A wrong value (too long, bad phone) stays in the sheet with its message. What is typed is **not saved** unless "บันทึกแล้วส่ง" is pressed.
5. **Incomplete means:** delivery lacks address, name or phone; pick-up lacks name or phone. Pressing copy / LINE then opens the sheet "ข้อมูลผู้รับยังไม่ครบ" with what is missing. "บันทึกแล้วส่ง" saves what is typed and sends even if something is still missing (it does not ask twice). If saving fails (storage), the sheet stays with a red line and nothing is sent.
6. **Long-link warning** at more than 8000 characters of the finished link (Thai letters become 9 characters each); a normal 20-line message is about 6,000. Over it, a warning line shows under the preview (icon + words) and a toast repeats it when LINE is pressed; LINE still opens.
7. **Copy** uses `navigator.clipboard.writeText`; when the browser refuses a toast says "คัดลอกไม่ได้ ลองกดค้างที่ข้อความแล้วเลือกคัดลอก". LINE opens in a new tab with `noopener,noreferrer`.
8. **Card on the page:** "ข้อความสั่งยา" is always there (even with nothing ticked: the box says to tick a medicine, both buttons are off). The bottom-bar button "ดูข้อความสั่งยา" is a real button now: it scrolls to the card (it was "coming soon").
9. **Demo (`?demo=…`)** keeps the recipient in memory only. Test links: `&recipient=full` (made-up recipient), `&mode=pickup`, `&sheet=recipient`, `&sheet=incomplete`.
10. **Whitespace:** every part is squeezed to single spaces, so a line break typed in the address becomes a space and the message never has a broken line.
11. **Part F (11.3a notes):** the shop name label has a red star (`*`; the box has `aria-label="ชื่อร้าน"` and `aria-required`), and the fee label is "ค่าส่ง" so "บาท" shows once (in the box). Own commit.
12. The test that said the order page "never writes" now says: no file mentions `restoreRoot`, `startFresh`, `setItem`, `removeItem`, `localStorage` …, and only `OrderPage.tsx` names `saveRoot`.

13. Tests: 938 (877 before). JS 546.26 kB, gzip 152.90 kB (was 534.20 / 149.62). `check:overflow` 1176 checks, 0 problems. `check:overflow`: 1176 page checks, 0 problems (new routes and 6 pressed scenarios for the message card added to the script; the shop scenarios there now use the label "ค่าส่ง").

### Missing tokens (no colour was made)
None. The card uses the same tokens as 11.2 / 11.3a (`--color-primary*`, `--color-border*`, `--color-warning-ink`, `--color-error-ink`).

### Still open for the owner
- Try a long order on a real phone: is 8000 the right warning length for the LINE link?
- The recipient has to be typed again on a new device (not in the backup file). Fine?

## M4 PR 11.3b-2a — compare shops, choose a shop, add prices (2 พ.ย. 2569)

Branch `m4-pr11-order` (PR #39, draft). Scope 2a only: no "สั่งแล้วใช่ไหม" sheet, no saved order, history, receiving, Home button or stock cut. `prices.ts`, schema, storage keys and data version (3) are not changed. New: `domain/v3/orderShops.ts`, `pages/v3/OrderCompare.tsx` (+css). The only price writer is `upsertPrice` (called by `saveShopPrices`), saved with `saveRoot`; a demo keeps everything in memory.

### Rules locked by the owner (built as given)
1. Shop order: every price (cheapest first) → missing some (fewer missing first, then cheaper) → no price. Switch "รวมค่าส่ง": on = delivery shops add their fee, pick-up adds 0; off = no fee.
2. No "ซื้อเพิ่มอีก … ส่งฟรี" line. A shop that misses prices can be chosen (no warning sheet) and has "ใส่ราคา".
3. Price sheet: only the lines this shop has no price for; typed (free) medicines get no box; price per order unit, optional.
4. The TEMP switch is removed. Delivery shop → "ส่ง <address>", pick-up shop → "มารับเองค่ะ", then name and phone. No shop → neither line. No shop at all → "เพิ่มร้านแรก".
5. "บันทึกว่าสั่งแล้ว" is faded with the chip "เร็ว ๆ นี้" and does nothing.

### Decided on my own — please check
1. **Switch "รวมค่าส่ง" starts ON.**
2. **"ถูกที่สุด"** goes to every shop with all prices whose total equals the lowest among such shops, and only when there are at least 2 shops (one shop alone is not "cheapest"). Total follows the switch.
3. **Hidden `freeOver`:** the data still keeps it (11.3a; an edit that does not touch it keeps the old value). It is no longer counted anywhere: `orderCompare` charges the shop's fee whenever a delivery shop has at least one priced line, and `shopSub` / `deliveryText` no longer print "ซื้อครบ ฿X ส่งฟรี" (fixed 3 พ.ย., see below). A shop with fee 0 still shows "ส่งฟรี" in the list and "ค่าส่ง ฿0" in the chosen-shop part.
4. Compare card shows only when something is ticked. With nothing ticked only the old hint shows (also when there is no shop).
5. A shop with no price for any line shows "ยังไม่มีราคา" instead of a total, and the chosen-shop part says "ร้านนี้ยังไม่มีราคายาที่สั่ง".
6. Chosen-shop part: name, phone (or "ยังไม่ใส่เบอร์โทร"), "ยอดรวม ฿X", fee line ("ค่าส่ง ฿40", "ค่าส่ง ฿40 (ไม่รวมในยอด)" when the switch is off, "มารับเอง ไม่มีค่าส่ง"), yellow "ไม่รวม N รายการ". "โทรหาร้าน" is a `tel:` link only when the shop has a phone. A chosen shop is marked "เลือกแล้ว" (icon + word).
7. The old "ส่งทาง LINE" button is now "เปิด LINE" (one set of buttons, inside the message card, used with or without a shop). Incomplete-recipient rule with no shop: name and phone needed (as pick-up).
8. Price sheet: saving with nothing typed stays open with "ยังไม่ได้ใส่ราคา"; 0 / text shows "ใส่ราคาเป็นตัวเลขมากกว่า 0" under that box and saves nothing; typing the same unit again replaces the row. A regular medicine's price saves with the line's count per unit; a house medicine's with 1. Date = today.
9. First shop added from this page uses the same form and `addShop` as 11.3a; the page then shows it in the comparison (not chosen automatically).
10. Demo: `orderDemoRoot` unchanged (no shops); `&shops=three` adds three made-up shops (ก delivery ฿40, ข pick-up, ค delivery ฿30 missing 2 prices).
11. Tests 975 (938 before). JS 561.07 kB, gzip 156.97 kB (was 546.26 / 152.90). `check:overflow` 1356 checks, 0 problems (new routes and 11 pressed scenarios).

### Missing tokens (no colour was made)
None.

### ตัดสินแล้ว 3 พ.ย. 2569
- **`freeOver` = เลิกนับ ข้อมูลยังเก็บไว้.** `orderCompare` no longer reads `delivery.freeOver`; `ShopRow` lost `freeShipping`, `buyMore`, `buyMoreText` (and `buyMoreText()` is gone). Old data with `freeOver` 500 and items 600 still pays the fee 40 (total 640 with the switch on). `shops.ts` is unchanged, so `updateShop` keeps the stored value.
- **ร้านราคาไม่ครบ = ไม่ขึ้นอันดับเหนือร้านที่ครบ** — kept as built, no change.

Own choices in the 3 พ.ย. fix: (1) `feeLine` lost its `row` argument (nothing left to read from it); a fee-0 delivery shop now reads "ค่าส่ง ฿0" (the function's normal text) instead of "ค่าส่ง ฿0 (ส่งฟรี)". (2) `deliveryText` for fee 0 plus `freeOver` says "ให้ร้านส่ง ส่งฟรี". (3) Older sections of this file that describe the "buy N more" rule (11.1) are history and were left as written.

## M4 PR 11.3b-2b — "สั่งแล้วใช่ไหม" sheet and saving the order (4 พ.ย. 2569)

Branch `m4-pr11-order` (PR #39, draft, status unchanged). Scope 2b only: no history (11.4), receiving / stock (11.5), Home buttons (11.6), receipt scan. Schema, `prices.ts`, storage keys and data version (3) are not changed. New: `domain/v3/orderPlace.ts` (`placeOrder`, `shortestAssignmentId`), `markOnOrder` in `orderLines.ts`, `pages/v3/OrderBook.tsx` (+css), `withDemoWaitingOrder` in `orderDemo.ts`. Changed: `leftOf` exported from `orderDraft.ts`; `OrderCompare.tsx` exports `PriceRow` (the price box row, now used by both the 2a "ใส่ราคา" sheet and the new sheet) and `PriceSheet`; `OrderView` has `nowIso` and `onRoot` (tests) props. An earlier attempt of this step (`orderActions.ts`, commit d68e465) was replaced by this one.

### Locked by the owner (built as given)
1. `placeOrder(root, lines, shop, includeShipping, typedPrices, now, newId)` is pure and returns a new root with ONE more order; only ticked lines with `qtyOrdered > 0`, none = refused. Status `waiting`; `shopId`; `shopName` = the shop's name now; `includeShipping` = the switch now; `shippingFee` = the shop's fee for a delivery shop even when the switch is off, none for a pick-up shop.
2. Each line: `source`, `qtyOrdered`, `sellUnit`, `perSellUnit` (a typed medicine only when it was typed, never filled in), `unitPrice` (the shop's latest price the comparison used, or the price just typed; none when there is none), `qtyReceived` 0, `leftover` null, `addToList` of a typed medicine as ticked.
3. A medicine line with empty `shares` gets ONE share = `qtyOrdered x perSellUnit` for the member whose stock runs out first (`leftOf`); the same stock: the member who comes first in the app's list. A line that already has shares keeps them as they are.
4. The sheet "สั่งแล้วใช่ไหม" opens after a copy that worked or after "เปิด LINE" when a shop is chosen, and from "บันทึกว่าสั่งแล้ว" (no longer faded, no "เร็ว ๆ นี้"). No shop = no sheet (the button is not shown; copy / LINE work as before). It shows shop · N รายการ · total (same number as the comparison card); for lines the shop has no price for: "ใส่ราคาที่ร้านคิด (ไม่บังคับ)" with the 2a price row, none for typed medicines, and the small line "ราคาที่ใส่จะถูกจำของร้านนี้ ตรวจให้ถูกก่อนกด". Buttons "สั่งแล้ว" (main) and "ยังไม่ได้สั่ง".
5. "สั่งแล้ว": blank box = skipped; 0 or not a number = the sheet stays, message under the box (as 2a), nothing is saved. Otherwise order + typed prices in ONE `saveRoot` (prices only through `upsertPrice` via `saveShopPrices`). A failed write: old data unchanged, sheet stays with the message. Success: sheet closes, the booked lines leave the list (unticked lines stay), toast "บันทึกใบสั่งแล้ว", same page. "ยังไม่ได้สั่ง" (also X, curtain): closes, nothing saved, the typed text is dropped.
6. A medicine / house medicine on a `waiting` or `partial` order, with that line not fully received and not `dropped`: a suggested line starts unticked with the badge "สั่งแล้ว รอรับ" (icon + words); can be ticked by hand. A medicine added by hand stays ticked and shows the badge too. Typed medicines are never matched. With no open order the lines are exactly as before (`buildOrderLines` is not changed; the page applies `markOnOrder`).
7. `?demo` writes and reads no storage; the saved order lives in memory (`onRoot` lets a test see it). New demo link `&orders=waiting`: one shop (ร้านทดสอบ ก) and one waiting order for the first suggested medicine.

### Decided on my own — please check
1. **`unitPrice` when the shop's price was converted from another unit** (the line is ordered in boxes, the shop's price is per strip): left out, because a price for a different unit written as the line's unit would be wrong. Only a price for the line's own order unit is kept.
2. **A price typed in the sheet** is for one unit of the line's order unit (as in 2a); for a regular medicine it is saved with the line's count per unit, for a house medicine with 1. A different unit than the remembered one adds a row (the old row stays).
3. **The total in the sheet** is the comparison card's number before anything is typed; it does not change while typing.
4. **Typed prices are checked on "สั่งแล้ว" only** (the box accepts only digits, comma and dot); the sheet's own message for a wrong value is the 2a text "ใส่ราคาเป็นตัวเลขมากกว่า 0".
5. **After saving, the chosen shop stays chosen**; the comparison card disappears when nothing is ticked (as before).
6. Nobody uses a medicine any more (all stopped): the save is refused with "ยาบางตัวไม่มีคนใช้แล้ว เอาออกจากรายการก่อน".
7. Numbers: tests 1011 (975 before); JS 567.16 kB, gzip 158.44 kB (156.80 before); `check:overflow` 1440 checks, 0 problems (7 new pressed scenarios at 360 / 412px and 3 font sizes). Pictures: branch `shots-pr11-3b2b`.

### Missing tokens (no colour was made)
None.

### fix ซ้อนทับ 4–5 พ.ย. (after the owner looked at pictures 3 and 4)
Only CSS, the order page view and one shared component were touched: `Toast.tsx` / `Toast.module.css`, `OrderV3.tsx` / `OrderV3.module.css`, tests and `check-overflow.mjs`. No domain, schema, message text or data version.

**Found for real (all confirmed by measuring the build before the fix, 360px normal / large and 412px):**
1. The floating message was at `bottom: 84px` (Toast.module.css) and the order page's own bar is at `bottom: 72px` and 73px high, so the message sat at y 650–696 inside the bar (635–708), on top of the blue button. At the large font it was the same.
2. `.barButton` had no `border`, so the browser's own `2px outset` grey border showed around the blue button (all pictures since 11.2).
3. Not a fault: scrolled to the very end the last block (message card) ends at 559px (555 at the large font) and the bar starts at 635px, so nothing hides behind the bars. No padding was added.

**Fix**
- Floating message: `useToastAbove(ref)` in `Toast.tsx` measures the top edge of the page's bar and sets `--toast-bottom` on `<html>`; `Toast.module.css` reads it (`var(--toast-bottom, <old value>)`), the gap is one constant `TOAST_GAP` (12px). It follows the font size and safe area through a `ResizeObserver`, and the variable is removed when the page goes. Other pages do not set it, so they are exactly as before. It covers every floating message of the order page because they all come from the same `<Toast>`.
- `.barButton` now has `border: 0`, `font-family: inherit`, `cursor: pointer`, like the other main buttons of the page (`.line` in OrderMessage).
- Item 4 (owner decided 5 พ.ย.): "ดูข้อความสั่งยา" is `disabled` when 0 lines are ticked, with the faded look the message buttons already use (`.copy:disabled`, `.line:disabled`: `--color-border` background, `--color-ink-muted` text, not-allowed). It stays 52px high. The bar text "0 รายการ / ยอดรวม –" is unchanged. From 1 ticked line on it works as before; after saving an order nothing is ticked, so it is faded.
- A scan for other buttons with the browser's own border (every order-page state of `check-overflow`, including every sheet): none besides `.barButton`.

**Decided on my own — please check**
1. The owner pointed at the "บันทึกว่าสั่งแล้ว" button as the faded example, but its class (`.call` in `OrderMessage.module.css`) has NO `:disabled` style, so when nothing is ticked it is disabled but looks like an enabled outlined button. I used the faded look of `.copy` / `.line` instead and did NOT change the "บันทึกว่าสั่งแล้ว" button (not asked).
2. The bottom bar is `bottom: 72px` (a fixed guess of the menu height) but the menu is 73px high at the normal font and about 77px at the large one, so the bar overlaps the menu by 1–5px (the buttons themselves do not touch). Not changed (not asked); worth a look.
3. The LINE "too long" warning toast was not triggered in the scripted check (it needs a message above 8000 characters); it uses the same `<Toast>` so it follows the same rule.
4. New permanent checks in `scripts/check-overflow.mjs` (run with `npm run check:overflow`, every order-page state at 360 / 412px x 3 font sizes): no two buttons / links / tick boxes overlap (page content that scrolls under a bar is not counted), no button with the browser's own border, the floating message does not touch any fixed or sticky bar and keeps at least 8px above the one under it, and at the end of the page the last block ends above the bars. Run against the code before the fix it reports 126 problems (border on the main button and 37 floating-message cases), after the fix 0.
5. Numbers: tests 1014 (1011 before); JS gzip 158.69 kB (158.44 before); `check:overflow` 2040 checks, 0 problems. Pictures: branch `shots-pr11-3b2b-fix`.

## M4 PR 11.4 — order history, cancel a waiting order, "สั่งซ้ำ" (5 พ.ย. 2569)

Branch `m4-pr11-order` (PR #39, draft, status unchanged). Scope: history, cancel (waiting only), reorder, and the two small fixes from 2b. **Not built:** receiving, stock, changing an order to `partial` / `received` (11.5), Home buttons (11.6), receipt scan. Schema, storage keys and data version (3) unchanged; `?demo` writes nothing. New: `domain/v3/orderHistory.ts` (`filterOrders`, `orderTotal`, `stillWaiting`, `cancelOrder`, `reorderLines`, `reorderMessage`, `bangkokDay`), `clearOnOrder` in `orderLines.ts`, `withDemoHistory` in `orderDemo.ts`, `pages/v3/OrderHistory.tsx` (+ css). Changed: `OrderV3.tsx`, `OrderPage.tsx`, `DraftReason` / `REASON_LABEL` (`repeat` = "สั่งซ้ำ"), `OrderV3.module.css`, `OrderMessage.module.css`, `check-overflow.mjs`.

### Locked by the owner (built as given)
1. History is a view inside `OrderView` (`#/n/order?screen=history`; the other test-link options are kept), so ticked lines survive going there and back and the phone's back button returns. Opened from the clock button (no longer ComingSoon). Header: back (to the order page), clock icon, "ประวัติการสั่งยา"; main menu, no bottom bar. Test link `#/n/order?demo=normal&screen=history&orders=history` (four made-up orders, one per status).
2. Three pills (`aria-pressed`): ทั้งหมด / รอรับของ (waiting + partial) / รับแล้ว (received); starts at ทั้งหมด; cancelled only under ทั้งหมด; newest `createdAt` first; empty = card "ยังไม่มีใบสั่งในหมวดนี้".
3. Card: icon + date ("12 ต.ค. 2569") + `shopName` + "N รายการ"; right: status chip (waiting / partial yellow, received green, cancelled grey; icon + word) and the total (bold 18px navy).
4. Buttons: waiting = faded "รับของแล้ว" + "เร็ว ๆ นี้" (does nothing) and working "ยกเลิกใบสั่ง"; partial = yellow "ยังรอ N รายการ", faded "รับของที่เหลือ" and "ไม่รอแล้ว" (both "เร็ว ๆ นี้", no cancel); received / cancelled = "สั่งซ้ำ" (light blue, icon).
5. Cancel sheet "ยกเลิกใบสั่งนี้ไหม": "<shop> · <date> · N รายการ", small line, red "ยกเลิกใบสั่ง", "ไม่ยกเลิก". Confirm = status `cancelled`, `closedAt` = now, nothing else touched, ONE write; failure = old data stays, sheet stays with a message; success = sheet closes, toast "ยกเลิกใบสั่งแล้ว". Only `waiting` (checked in the domain too). The medicines of a cancelled order are normal suggestions again (`markOnOrder` ignores `cancelled`; tested).
6. "สั่งซ้ำ": back to the order page, lines ADDED to the list that is there (nothing removed; a medicine already in the list keeps its line), all ticked, old `qtyOrdered` / `sellUnit` / `perSellUnit`, reason "สั่งซ้ำ" (grey), chosen shop cleared, no price copied. Deleted / stopped medicines skipped and counted. Typed medicines come back with name, kind, strength. Toast "คัดลอกรายการมาแล้ว ใช้ราคาล่าสุดของแต่ละร้าน" (+ " · ข้าม N รายการที่ไม่มีในรายการยาแล้ว").
7. Total of an order = sum of `unitPrice x qtyOrdered` of lines with a price + `shippingFee` when `includeShipping`; unpriced lines not counted ("ไม่รวม N รายการที่ยังไม่มีราคา"); no price at all = "ยังไม่มีราคา".
8. Fixes from 2b: "บันทึกว่าสั่งแล้ว" faded when disabled (`.call:disabled`, like `.copy` / `.line`); the bar sits exactly on the menu (see below).

### Decided on my own — please check (the prompt did not say)
1. **Card icon** = the illustrated `order` icon (36px round, the one from Home). The spec said only "ไอคอน".
2. **Total when a fee exists but no line has a price** = "ยังไม่มีราคา" (a bare fee is never shown as a total). The spec decided this case as "no price at all".
3. **Bottom bar fix (item 8):** the bar and the menu are now one sticky box (`.dock`); the bar is no longer `position: fixed` with a guessed `bottom: 72px`, so it follows the menu's real height at any font size (73px normal, ~77px large) and the 148px padding under the page is gone. `useToastAbove` now measures the dock, so on the history (no bar) the floating message clears the menu too.
4. **"สั่งซ้ำ" counts as "skipped"**: deleted / stopped medicine, a removed house medicine, a house medicine whose stock is not counted (the message says "ไม่มีในรายการยาแล้ว" for those too). A medicine already in the list is NOT counted (silently kept).
5. **"สั่งซ้ำ" always goes back to the list**, even when nothing was added (then the toast still says what happened).
6. **A typed medicine stays typed** even if its name is now a medicine of the app (spec: "as typed"). The first draft of this step swapped it for the app's medicine; that was removed.
7. **After a cancel** the lines that carried the "สั่งแล้ว รอรับ" badge lose it; a suggested line that is still unticked goes back to what the suggestion says (ticked when low and something is needed); a line the owner ticked by hand, or added by hand, keeps its tick (`clearOnOrder`). A medicine still on another open order keeps its badge.
8. **Faded buttons** are `aria-disabled="true"` buttons with the chip inside; pressing shows no message (the spec said nothing happens, unlike `ComingSoon`).
9. **Pills** pressed = `--color-primary-tint` fill, `--color-primary` border (as the kind grid); not pressed = white with a grey border. Card chips use existing tokens (`--color-warning-*`, `--color-success-*`, `--color-border` + `--color-hero-ink-muted`). No new colour.
10. **Status words:** "รับแล้ว" (spec) on the chip and pill, "ยกเลิก" for cancelled, "รอรับของ" / "รับบางส่วน".
11. **Dates** are the Thai day of `createdAt` (a phone saves UTC; cutting 10 letters would be a day early between 00:00 and 07:00).
12. **No cap:** 100 orders are all drawn (tested).
13. **Board H is not in the repo**, so nothing could be compared pixel by pixel; the build follows the text spec only. Differences from the text spec: none known.

### Numbers
Tests 1054 (1014 before); JS gzip 161.29 kB (158.69 before); `check:overflow` see HANDOFF. Pictures: branch `shots-pr11-4`.

## M4 PR 11.5 — receiving

Built from boards #67 / #75 / #72 of the M4 canvas (11.5c). 11.5a (domain) and 11.5b (a bottom sheet from a text spec, because the wrong canvas was read) came first; 11.5c replaced the sheet by the screen of the boards. Text of the boards: `receive.md` of the canvas export.

### Domain choices (11.5a, `orderReceive.ts`)
1. A line left out of the input counts as 0 received.
2. A stopped or missing share is skipped (named in `skipped`) and the received amount is split over the remaining people.
3. Tubes / drops are handed out one whole tube at a time, to the largest share first; people left without one are named in `noTube`.
4. No `perSellUnit` = 1; the amount of medicine is floored to whole units.
5. Kind `other` is never counted = no stock update.
6. A house item whose order unit differs from its stock unit = error, nothing is saved. A missing house item is ignored.
7. The result is re-checked with `rootSchema` before it is returned.
8. Receiving 0 everywhere keeps the order partial.
9. `dropRest` also drops short lines that have no leftover decision yet.

### Domain changes in 11.5c
1. `ReceiveInput.unitPrice` (> 0): becomes `line.unitPrice` and is remembered for the order's shop through `upsertPrice` (same sell unit and per-unit count as `placeOrder`), dated today. 0 or empty keeps the old price. A typed (`free`) line only gets `line.unitPrice` (rule 2 of 11.1: no place for a remembered price). A negative or non-finite price is refused (nothing saved).
2. The price is saved even when 0 arrived (the board writes every typed price). If the shop was deleted, or the medicine / house item is gone, the line price is kept and no remembered price is made (a price row pointing nowhere would make the whole root invalid and block the receive).
3. `ReceiveInput.expiry`: passed as `newExpiry` to `refillStock` for every share of the line; a house item gets the same nearer-date rule (`mergeExpiry`) but only when its stock is counted (a house item with no count is "no update", as before). Used only when something arrived.
4. No maximum: the line is complete when `qtyReceived >= qtyOrdered`; stock adds what arrived (the 11.5b cap was the owner's answer for the sheet; the board says "no maximum").
5. `stockGainOf(root, line, got)` gives the stock line of a card (amount and unit, or "not counted"). Same rules as `receiveOrder` (stopped people, kind `other`, tubes).
6. `receiveOrder(..., newId)` takes the id maker for a new price row (default `defaultNewId`; the screen's dry run passes a counter).

### Screen (11.5c: `OrderReceive.tsx`, `OrderHistory.tsx`, `OrderV3.tsx`)
1. A full screen inside `OrderView` like the history: `?screen=receive&order=<id>`. Header: round back (to the history), cart icon, "รับของแล้ว"; no bottom menu. A waiting order = all its cards; a partial one = "rest" mode. An unknown or already closed order opens the history instead.
2. Summary card (board 3.1), h2 "รายการยา (N รายการ)", one card per line (3.3), the receipt button (3.4), sticky bar "ยืนยันรับของ" (3.5). The bar is drawn into the page's `.dock` (a portal into the box the page keeps there), so the floating message still floats above it.
3. Save = ONE `saveRoot`. Success: history (pill "ทั้งหมด") and the toast "บันทึกรับของแล้ว สต็อกอัปเดตแล้ว", the order page's lines go through `clearOnOrder`. Failure: stay, "บันทึกไม่สำเร็จ ลองอีกครั้ง" (or the domain's own text) in a red message just above the button.
4. History card "ไม่รอแล้ว" (board #72 has no confirm sheet): one press = `dropRest`, one write, toast "ปิดใบสั่ง ไม่รอของที่เหลือแล้ว". A failed write shows "บันทึกไม่สำเร็จ ลองอีกครั้ง" above the list. The 11.5b confirm sheet and the 11.5b receive sheet are gone.
5. Typed (`free`) lines that arrived (> 0) and are ticked "เพิ่มเข้ารายการยา": exactly one goes straight to `#/n/meds/new?name=…&kind=…&strength=…&unit=…` (demo link keeps `demo=`); more than one stay on the history and the 11.5b sheet "เพิ่มยาเข้ารายการไหม" lists all of them (the first one too, because the page is not left). None ticked: just the history.
6. `AddMedPage` now reads `name`, `kind`, `strength` (a number) and `unit` also on the live page (before: demo only); `step` stays demo-only. A wrong kind, unit or number is ignored. Pack size and count are NOT filled (the page has no such parameter; see below).
7. Test links: `#/n/order?demo=normal&screen=receive&orders=history&order=o1` (normal) and `…&order=o2` (rest). `&sheet=receive` is gone. Demo writes nothing (as before).
8. `check-overflow`: routes and 13 scenarios (normal, rest, short line, "ไม่รับแล้ว", price, long price + long numbers, expiry, wrong-price message, all 0, rest short line, done toast, done to the add page, "ไม่รอแล้ว" toast) at 360 / 412 x 3 font sizes.

### Differences from the boards
1. **Receipt scan** ("อัปเดตราคาจากใบเสร็จ", board #71) is not built (no OCR): the button is the faded "เร็ว ๆ นี้" one.
2. **"ยอดรวมที่จ่าย"** is the live sum of got x typed price (no shipping fee). Rest mode adds the old total of the order (`orderTotal`, fee included if the order had it). The board saves this as the order's new total; here there is no `total` field: the history card still shows `orderTotal` = sum of `line.unitPrice x qtyOrdered` (+ fee), so the typed prices change it but "got" vs "ordered" is not reflected.
3. **Stock line unit** follows the medicine kind (เม็ด / แคปซูล / ซอง / มล. / หลอด / ขวด) or the stock unit of a house item, where the board always says "เม็ด" or the order unit. Lines that will not change stock (kind `other` with no stock rule, house item with no count, nobody left to count for) show the grey "ไม่นับสต็อก ยานี้ไม่อัปเดตสต็อก" (the board shows nothing; the spec asked for it).
4. **Prefilled price** is the newest remembered price of the shop for the item in the line's own sell unit; a price in another unit is not converted.
5. **Typed lines** have the price box as in the board, but the price only sets `line.unitPrice`; nothing is remembered for them (no place for it).
6. **"(M เม็ด)"** is the kind's small unit word, left out when the sell unit is that word or the box size is unknown; house and kindless typed lines never show it.
7. **"เพิ่มเข้ารายการยา"** opens the add-medicine page with name, kind and strength only. The board says the app fills "ชื่อ ความแรง ชนิด ขนาดบรรจุ และจำนวน"; pack size and count need the page to take more parameters and were not added.
8. **Toast** is always the board's text. The 11.5b variant "ยังรอ N รายการ" for a partial result is gone.
9. **Rest mode rows** are the lines not finished and not dropped (11.5b rule), a bit wider than "leftover = waiting": a line a partial order never got to (leftover still null) has a card too.
10. **Safety notes** (never counted / skipped / not enough tubes) are the yellow box at the end of the list, above the bar (the board is silent).
11. **"ยืนยันรับของ" is faded** while every number is 0 and nothing is set to "ไม่รับแล้ว" (board: always on). A price that is not a number marks the box (red border + text) and stops the save with a message.
12. **Expiry** field is on every card of a medicine or house item (as the board); for a house item with no stock count the date is ignored (no update).
13. **Sheet "เพิ่มยาเข้ารายการไหม"** is kept from 11.5b only for the "more than one" case (see Screen 5); with one item the toast is not seen because the page changes.
14. **Phone line** is plain text with the icon (not a call link); not shown when the shop was deleted or has no phone. The delivery line comes from the shop, or from the order's `shippingFee` if the shop is gone.

### Missing tokens (no colour was made)
Board colours not in `tokens.css`, replaced by the nearest token: #FFF7E0 (short box) -> `--color-warning-tint` (#FEF7E0); #6B4400 (short box text) -> `--color-warning-ink` (#8A5300); #0D652D (stock line) -> `--color-success-ink` (#137333); #BFD3EE / #4A5568 / #EEF1F5 (faded button) -> `--color-border` / `--color-ink-muted`; amber chip "ยาใหม่" -> `--color-warning-tint` / `--color-warning-ink`; white text on the primary button and the pressed pill is the literal `#fff`, as in the other order pages.

## Overnight: 11.6 and small fixes

Decided while building (no owner answer yet):
- Home links (item 1) are plain `#/n/order` with no `?demo=` suffix, like the "รายการยา" tile. The old test "Home does not contain /n/order" in `OrderV3.test.tsx` was turned round (Home now links to it).
- The "สั่งยา" link and the list's low-stock link keep their look but are links, not faded buttons; the faded look of the coming-soon wrapper is gone for them.
- Liquids (item 3): new `formatDose(med, n)` in `home.ts` (liquid = plain decimal, else `formatAmount`). Used for doses on Home, the medicine list, the detail, the refill preview, ml stock on the detail and the owner list's "เหลือ …" line. Not changed: house items (`houseDetail.ts`) and the pack size line "1 ขวด = N มล." in `addMedicine.ts`, because they are not doses of a liquid medicine assignment.
- Tubes (item 4): chip words are the medicine list's words: "ใกล้หมด" (opened, no spare, kind low) and "หมด" (none, kind out, so it also counts in the "ยาหมดแล้ว" warning line). `isLowStock` is untouched. An expired tube is still listed as expired first.
- Birth year (item 5): while 1-3 digits are typed the hint reads "พิมพ์ปี พ.ศ. 4 หลัก ตั้งแต่ 2400 ถึง <ปีล่าสุด>" (neutral) and "บันทึก" stays pressable; pressing it with that value turns the field red and saves nothing. After that the field stays red until the year is valid. Other blockers (name, relation) still grey the button as before. The old test that typed "25" and expected a grey button was changed to "1999".

## M4 PR 8a — edit medicine data (typo fixes), boards #23 - #27, #38

Boards: #23 the "แก้ไขยานี้" sheet on the detail page, #24 edit page (personal), #25 "ตรวจก่อนบันทึก", #26 edit page (house), #27 kind-change sheet, #38 the house sheet whose "แก้ข้อมูลยา" is now a link. Text and layout follow `canvas4/edit-med.md`.

### What was built
- Domain `src/domain/v3/editMedicine.ts` (47 tests): `draftFromCurrent`, `changedFields`, `needsConfirm`, `evaluateEdit` (pack line, "ตอนนี้มีรวม N …", "พอใช้ประมาณ N วัน", confirm rows, notes, the grey bar sentence), `changeKind` / `resetForKind`, `applyEdit`. An edit is **not** a MedEvent: `events` is never touched, one `saveRoot` on save.
- Screens: `EditMedV3.tsx` + `EditMedPage.tsx`, routes `#/n/meds/:assignmentId/edit` and `#/n/house/:houseItemId/edit` (house items are addressed by their id, as `&item=<id>` on the list). The pencil on the detail page opens the sheet; the house info sheet's button is a link. Reused from the add form: `planStock`, `sizeFields`, `countFields`, `packLine`, `nameProblem`, `strengthOf`, tiles and number-box styles (`parseNum`, `nameProblem`, `validDate` are now exported and `sizeDraftOfPack` was split out of `planStockWithPack`; no behaviour change).
- `components/v3/flash.ts`: a one-time message in memory carried to the next page (not storage).

### Rules from the team lead (built as written)
a. Shared medicine: pack-card note "ยานี้ใช้ร่วมกับ <names> ชื่อ ชนิด ความแรง และขนาดบรรจุจะเปลี่ยนของทุกคน" and stock-card note "จำนวนที่มีและวันหมดอายุ แก้เฉพาะของ <owner>"; none when nobody else uses it. "Others" = any other assignment of the same medication (active or stopped); a person taken out of the house is left out of the names ("คนอื่น" if only such people are left).
b. When the pack changes, every other assignment's `count` stock keeps its TOTAL pieces, written with the new strip size (whole strips + loose); its counting day is kept. Tested.
c. Cross-group kind change only when nobody else uses the medicine; otherwise the sheet says "ยานี้มีคนอื่นใช้ด้วย …" with only "ตกลง". Pack and counts are cleared and "buy as" goes to the default of the group.
d. A stock written here is a recount: `countedOn = today`; "ไม่นับสต็อก" = `stock: null` and pack `none`.
e. After saving: back to the medicine page (house: the house list, sheet closed) with the toast "บันทึกการแก้ไขแล้ว". The edit sheet's second row ("เปลี่ยนวิธีกิน") is a faded "เร็ว ๆ นี้" row.
f. Duplicate name (same person, ignoring case and spaces): a yellow note, saving allowed.
g. Allergy hint: not built.

### Own decisions while building
1. **Prefilled counts are what is there TODAY** (saved count minus the doses since the counting day, `stockNow`), not the count of the counting day, so the numbers equal the detail page. If buy-as, pack and counts are all untouched, the stock row is **not** rewritten (its counting day stays). Any change of those three, or a cross-group kind, rewrites it with `countedOn = today`. Stopped medicine: the saved count as it is.
2. **A medicine with no pack but a count** (`pack: none`, many in the demo data) shows a "นับเป็นเม็ด/ซอง/มล./ชิ้น" tile (`buy = loose`) next to the board's tiles, so its count is not lost on opening.
3. **House medicines have no pack size in the data** (`stock: { qty, unit }` only). So the house page has no "ขนาดบรรจุ" card; "นับเป็นอะไร" is "ไม่นับสต็อก" + the units of the kind (+ the saved unit, even an unusual one like "ตลับ"), and "จำนวนที่มีตอนนี้" is one number in that unit. The board's "10 เม็ดต่อแผง" and "40 เม็ด" cannot be shown. Changing the unit or number asks the confirm sheet (rows "นับเป็น" / "จำนวนที่มีรวม"). The low-stock mark `lowAt` is kept only while the unit stays the same (and the kind group); an empty number means not counted.
4. **A dose that does not fit the new kind blocks the save** (e.g. 1 pill per time cannot become a liquid dose; the schema's `doseProblem` would refuse the root). The page shows an amber note "วิธีกินเดิมใช้หน่วยของชนิดเดิม ต้องปรับวิธีกินก่อนถึงจะเปลี่ยนเป็นชนิดนี้ได้" and the grey bar says "กรอกข้อมูลที่จำเป็นให้ครบก่อน". Until the dose change step exists, tablet -> liquid is therefore not savable; tablet -> sachet / other / capsule is. The dose is never converted for the person. **Question for the owner / next step (8b).**
5. **Days line** ("พอใช้ประมาณ N วัน") is shown for every counted personal medicine in pieces or ml that is in use (the board says solid only); uses `daysLeft` / `leftTextFor` with the current schedule. The words are never doubled ("พอใช้ประมาณ 3 สัปดาห์").
6. **Confirm rows** are shown only when the text changes; a row of "พอใช้ประมาณ" only with a pack/count change. The fallback row "จำนวนที่มี / ค่าเดิม / ค่าที่แก้แล้ว" is used when a confirm is needed but no row differs.
7. **Duplicate name for a house medicine**: "มียาสามัญชื่อนี้อยู่แล้ว" (rule f has no owner there).
8. **Name rules** are the add form's (2 - 60 letters); an empty name says "ต้องกรอกช่องนี้", a one-letter name the add form's sentence. A wrong strength ("ความแรงต้องเป็นตัวเลขมากกว่า 0") stops the save like the add form.
9. **Kind labels** are the add form's (ยาเม็ด, ยาน้ำ, ผงชงดื่ม ...), not the board's short ones (เม็ด, น้ำ/น้ำเชื่อม ...), so one name is used everywhere. The sheet title uses the same word.
10. **Default "buy as" after a group change** is the add form's `DEFAULT_BUY` (drops -> ขวด; the board says หลอด for the tube group).
11. The kind sheet's link "ไปที่ เปลี่ยนวิธีกิน (หมอสั่งใหม่)" is a faded "เร็ว ๆ นี้" button (dose change is the next step); the board's href was a wrong link anyway.
12. Back arrow on the edit page leaves without asking (the board draws no "discard?" question).
13. Test links: `#/n/meds/a4/edit?demo=normal`, `#/n/house/h5/edit?demo=normal`, `#/n/meds/a4?demo=normal&sheet=edit`. A demo saves nothing (not even a read of storage) and goes back with the message.
14. `check-overflow`: 9 routes and 33 pressed scenarios (tablet box, strip, bottle, not counted, required missing, duplicate name, long numbers, confirm sheet x 3, kind sheet, liquid / sachet / cream / other after the kind sheet, cream, shared medicine, house x 9, saved x 2, the detail sheet, the house info sheet) at 360 / 412 x 3 font sizes.

### Differences from the boards
Items 2, 3, 4, 5, 9, 10 above; the board's fixed "แก้เฉพาะยาของ พ่อ ยาของ แม่ ไม่เปลี่ยน" is replaced by rule a; the board jumps to MedsList after saving (rule e); the board draws no toast.

### Missing tokens
None new. The board colours map to existing tokens (#E4F0FE `--color-primary-tint`, #005FD6 `--color-primary-ink`, #E6F4EA / #137333 `--color-success-*`, #FEF7E0 / #8A5300 `--color-warning-*`, #C5221F `--color-error-ink`, #E3E8EF `--color-border`, #80868B `--color-border-strong`). The button text colour `#fff` is the one the add form already uses.

## M4 PR 8b — change how to take ("เปลี่ยนวิธีกิน"), boards #41 - #49, #52

Boards: #41 clean, #42 edited, #43 new meal, #44 removed meal, #45 low stock, #46 chosen days (weeks), #47 discard sheet, #48 liquid, #49 cream, #52 four meals (layout A: one row per meal + a bottom sheet). Text and layout follow `canvas4/dose.md`. Page `DoseChangeV3.tsx` + `DoseChangePage.tsx`, route `#/n/meds/:assignmentId/dose`; the faded row "เปลี่ยนวิธีกิน (หมอสั่งใหม่)" of the edit sheet is now a link (hidden for a stopped medicine).

### What was built
- Domain `src/domain/v3/doseChange.ts` (40 tests): `draftFromSchedule`, `toggleMeal` / `stepMeal` / `setTiming` / `setSpoon` / `toggleDay` / `setAltDays`, `isChanged`, `mealStatus` (chips), `mealSub`, `buildDoseSchedule`, `summarize` (the "สรุปก่อนบันทึก" texts), `applyDoseChange`.
- `applyDoseChange(root, assignmentId, newSchedule, reason, note, today, nowIso)` writes ONE `adjust` MedEvent (`from` / `to` snapshots, `effectiveOn` = today, `at` = now, reason `doctor` | `self_or_other`, trimmed note up to 200) and the assignment's new schedule, all or nothing: the whole root goes through `rootSchema` first and nothing is returned if it fails.
- **Never back-dated.** `walkUsed` (stock.ts) walks the PAST days with the schedule that is saved now. So before the new schedule is written, the stock is **recounted**: `count` / `volume` stock gets today's amount (`stockNow`, which still skips paused days) and `countedOn = today`. Tubes, no stock, and a count already made today (or later) are left as they are. Tested explicitly: counted 10 days ago, 2 a day, 100 pills: today 80 before and after the change to 3 a day; tomorrow 77 (a plain schedule swap would have said 70 today). Also tested for removing a meal, changing days, adding a meal, stop + resume in between, volume, and "no pack" stock. The recount writes whole strips + loose pieces (e.g. 5 strips + 3 loose may become 4 strips + 13 loose with the same total).
- After a save: back to the medicine page, toast "บันทึกวิธีกินใหม่แล้ว" (the board draws none), history card shows the entry.
- Demo (`?demo=...`, new demo house `dose` with a syrup a11, four meals a12, low stock a13, every 8 hours a14 on top of the normal one) writes nothing and reads no storage; it still goes back with the message.

### Rules from the team lead (built as written)
a. Days are per SCHEDULE: the day chips in the meal sheet change the days for ALL meals; hint "วันที่กินใช้กับทุกมื้อ" under the chips; every row's sub-line shows the shared days.
b. A saved every-other-day (`alt`) schedule shows a third pill "วันเว้นวัน" (selected). Tapping a day chip switches to chosen days with only that day; the pill takes it back (the saved anchor is kept); all 7 chips = daily.
c. The timing segment has THREE options ก่อนอาหาร | พร้อมอาหาร | หลังอาหาร (the board draws 2) so "with meal" from the add form is never lost. Bedtime has no timing.
d. Interval schedules (ทุก N ชั่วโมง): the page shows the card "ยานี้กินทุก N ชั่วโมง ยังเปลี่ยนวิธีกินในหน้านี้ไม่ได้", no save bar, a link back.
e. Stopped medicines: the entry row is hidden. If the address is opened anyway the page says "ยานี้หยุดแล้ว กลับมากินยาก่อน ถึงจะเปลี่ยนวิธีกินได้" (no save bar).
f. Dose limits of `rootSchema` apply through `doseRules`: tablets / capsules / other up to 4 a time, step 0.5 (sachet step 1), liquid step 2.5 ml from 2.5 to 100. The + button is disabled at the limit; the − at the minimum. (Dose.md says "no maximum"; the data model wins.)

### Own decisions while building
1. **Low-stock chip uses the setting `lowStockDays`** (default 14) through `isLowStock` of stock.ts, not a fixed 14. "หมด" = 0 days left today. The chip counts days even when the texts are in weeks.
2. **Texts of the lines.** Old / new line: `เช้า 1 เม็ด · เย็น 1 เม็ด (รวม 2 เม็ด/วัน)`; a removed meal `เย็น: ตัดออก` in its place; cream: names only. Because days are shared, chosen days are written once at the end of the line, `… · เฉพาะ จ พ ศ (รวม 9 เม็ด/สัปดาห์)` (the board writes them per meal); every-other-day is `วันเว้นวัน` and counts 3.5 days a week. When ANY side is not daily both lines use weeks. Days left: `daysLeft` of stock.ts (day by day with the real schedule) for the old schedule and for the new one on the recounted stock; the sentence is `พอใช้ประมาณ A → B` (or `พอใช้ ไม่ถึง 2 สัปดาห์ → …` when a side is 14 days or less in weeks).
3. **Chips on rows.** "เพิ่มใหม่" for a meal that did not exist; "แก้แล้ว" when its dose or timing changed, and also on every kept meal when the shared days changed.
4. **Turning a meal ON again gives 1 unit (liquid 5 ml)**, even if it had another dose before (as written in the brief). The new meal is "after meal".
5. **A cream keeps what the data has** (stand-in dose 1, timing): nothing shows for those; a cream meal turned on gets 1 and "after". Cream stock line is `ยาคงเหลือ สำรอง N หลอด` (ขวด for drops) with the sub-line "ครีมไม่นับวันที่พอใช้" / "ยาหยอดไม่นับวันที่พอใช้" (the board's "2 หลอด" cannot be told apart from the opened tube in the data, so it says "สำรอง", as the detail page does). A medicine never counted: `ยังไม่ได้นับยา`, no days, no chip.
6. **Stepper labels** are `ลดจำนวน เช้า` / `เพิ่มจำนวน เช้า` (the board has no meal in the label; four identical names are hard for a screen reader). The value is a read-out (`output`) named like `เช้า 2 เม็ด`.
7. **The last ON tile** stays pressed and does nothing when tapped (`aria-disabled`, not `disabled`, so it keeps its contrast and tap area).
8. **Kind labels** under the medicine are the add form's (ยาเม็ด, ยาน้ำ, ครีม ...), as in 8a decision 9.
9. **History card** (changed in this PR, tests updated): `เหตุผล: หมอสั่ง` / `เหตุผล: ปรับเอง หรืออื่นๆ` (the older guess "ปรับเองหรือไม่ใช่หมอสั่ง" of M4 PR 5b is replaced), the note on a third line in quotes “…”. If the two sides read the same in short words (only the days or the timing changed) both sides are written with timing and days. `HistoryRow` got `line3`.
10. **Not done / left for the owner**: the kind sheet of the edit page still has the faded link "ไปที่ เปลี่ยนวิธีกิน (หมอสั่งใหม่)" (a tablet -> liquid change needs the dose in ml, but this page works on the SAVED kind, so the two pages cannot yet be chained; question for the next step). Layout B / C and the compact / v77 boards are not built (not in the canvas as chosen layouts).
11. `check-overflow`: 7 new routes and 16 new pressed scenarios at 360 / 412 x 3 font sizes. One older 8a scenario ("detail edit sheet, dose row pressed") pressed the faded button; the row is a link now, so that scenario waits for the link instead of pressing it (nothing deleted).

### Differences from the boards
Items 2, 3 (days), 6 above; rule a (days per schedule instead of per meal), c (3 timing options), f (limit 4 / 100); the board has no toast after saving; the board draws no "stopped" or "interval" page.

### Missing tokens
None new. Board colours map to existing tokens: #006DF5 `--color-primary`, #E4F0FE `--color-primary-tint`, #005FD6 `--color-primary-ink`, #80868B `--color-border-strong`, #E3E8EF `--color-border`, #013073 `--color-navy`, #C5221F `--color-error-ink`, #5F6368 `--color-ink-muted`; the white button text `#fff` is the one the add form already uses. The board's sheet shadow comes from the existing Sheet component; the bottom bar's shadow `0 -1px 3px rgba(60,64,67,0.16)` has no token (the only elevations point downwards), so the bar uses the 1px `--color-border` line on top, like the edit page.

## M4 PR 13 — price per shop on the medicine page, boards #32, #35, #37, #40

Text and layout follow `canvas4/price.md` (sections 1 - 4). Domain `src/domain/v3/medPrices.ts` (30 tests), shared view `components/v3/PriceCard.tsx` (card + sheet), used by the detail page (after "ยาคงเหลือ", before the history, #32) and by the house medicine info sheet. Hidden for a stopped medicine (#35). The card and the order page use ONE store, `root.prices`, through `upsertPrice`; no new data, no schema change.

### Built as written
- Rows: one per shop in `root.shops` (newest price of this medicine, any unit): "อัปเดต <date>" or "ยังไม่มีราคา"; right "฿X / <unit>" + "≈ ฿Y ต่อ<unit>" (none for cream / drops, or when the row has no count per unit) or blue "ใส่ราคา". Labels "แก้ราคาที่ …" / "ใส่ราคาที่ …".
- Sheet #40: unit choices from the pack (box: กล่อง | แผง | เม็ด; strip: แผง | เม็ด; bottle: ขวด | เม็ด; sachet box: กล่อง | ซอง; liquid with ml: ขวด; cream หลอด, drops ขวด; no pack: the medicine's unit). Save = `upsertPrice` dated today, disabled while empty / 0. "ลบราคาร้านนี้" (only with a price) removes every price row of this shop and medicine. Toasts as the board. One `saveRoot` per save; demo writes nothing.
- No shops: help line + link button "เพิ่มร้าน" to `#/n/shops` (board silent). In a demo the link goes to the live shops page.
- House medicine: same card in the info sheet; unit = stock unit only, perSellUnit 1. Tapping a row replaces the info sheet by the price sheet; save / cancel return to the info sheet.

### Own decisions
1. Real shop list instead of the board's fixed ก / ข / ค.
2. The piece word is the medicine's own unit word (`unitWord`: เม็ด, แคปซูล, ซอง, หน่วย), so a price saved here is in the same unit the order page starts with.
3. Saving in another unit adds a row (upsert key is shop + item + unit); the card shows the newest, the order page may still use the older unit row. "ลบราคาร้านนี้" clears all of them.
4. A saved unit the pack does not offer (e.g. from the order flow) is added as an extra choice so editing keeps it.
5. House medicine has no `unit` field: used `stock.unit`; if not counted, a unit by its kind (tablet เม็ด, liquid / drops ขวด, cream หลอด, sachet ซอง, other หน่วย). An uncounted house medicine cannot be ordered, so such a price is only stored. House card shows no "≈ ต่อ" line (it would repeat the price).
6. Liquid per-unit line is per มล. (bottle price / ml).
7. Heading icon is the existing `shops` icon (the board's tag drawing uses hard-coded colours).
8. Demo house `price` (`?demo=price`): three shops, VitaminD ก ฿180/กล่อง and ข ฿65/แผง, cream ก ฿45/หลอด, house h5 ก ฿25/แผง.
9. `check-overflow`: 5 routes and 6 pressed scenarios added (nothing removed).

### Differences from the boards
Item 1, 5, 7 above; the board's per-unit line also shows for the single unit "เม็ด" (kept), and no "no shops" state is drawn.

### Missing tokens
None.

## M4 PR 9 — members tab: list, one member, edit member (boards #10, #11, #12, #14, #60, #61, Home "จัดการ")

Text and layout follow `canvas4/members.md`. Domain `src/domain/v3/memberEdit.ts` (`updateMember`, `removeMember`, `restoreMember`, `buildMembersList`, `buildMemberDetail`; 20 tests) and `draftFromPerson` in `members.ts`. Screens `pages/v3/MembersV3.tsx` (list, one member, edit, the remove question) and `MembersPage.tsx` (data). Routes `#/n/members`, `#/n/members/:id`, `#/n/members/:id/edit` (`/new` is still checked first). The edit page is the add form of PR 6a (`MemberForm` got an `extra` slot); it is not a copy.

### Built as written
- List: cards with avatar, name, "อายุ N ปี · ยา N รายการ" (age left out without a birth year; count = active assignments), chip "จัดยาทานเอง", fold "สมาชิกที่นำออก (N)" with removal date (short year, Thai date) and "นำกลับ", floating "เพิ่มสมาชิก" (hidden when empty), empty state #60.
- One member: header (back, name, "แก้ไข"), card "ข้อมูลสมาชิก", card "ยาที่ใช้อยู่ (N รายการ)" with "ดูทั้งหมด", empty block #61 with "เพิ่มยาให้<name>", allergy line, faded "แชร์ให้แพทย์", red "นำสมาชิกออก".
- Edit: title "แก้ไขข้อมูลสมาชิก", prefilled, edit-only red "นำสมาชิกออก" + note. Save goes to the detail page with "บันทึกแล้ว".
- The Members tab of the bottom bar and Home "จัดการ" are links (Home's keeps `?demo=` in a demo). A tap on a member in the Home strip still switches the "ยาของวันนี้" card (it was not coming soon), so it is unchanged.

### Own decisions
1. **Remove question** (the board has none): sheet "นำ<name>ออกจากรายชื่อไหม" + the sentence from the brief + red "นำออก" / "ไม่นำออก". Also reachable from the edit page.
2. **Remove = `removedAt` now** (soft). Assignments, history and prices stay. Home, the medicine list, the order page and the add forms already skip removed people, so nothing else was changed. After removing: back to the list, message "นำ<name>ออกแล้ว" (through `flash.ts`).
3. **"นำกลับ"** clears `removedAt`, message "นำ<name>กลับแล้ว". If the person is "ตัวฉัน" and another active "ตัวฉัน" exists, it is refused with "นำ<name>กลับไม่ได้ เพราะมี 'ตัวฉัน' อยู่ในรายชื่อแล้ว" under the list (role alert); nothing is saved.
4. **`updateMember`** has the same checks as `createMember`; the person is left out of the same-name warning and of the "ตัวฉัน" rule. It changes the five form fields only (colour, allergies, coverage, id, `removedAt` stay). A removed or unknown member gives "ไม่พบสมาชิกคนนี้" (page with a way back to the list).
5. **Removal date** is the Thai date of the saved time (`bangkokDate`), not the UTC date.
6. **Allergy line** shows the saved status words ("ยังไม่ได้บันทึกข้อมูลการแพ้ยา" / "ไม่มีประวัติแพ้ยา (ยืนยันแล้ว)" / "แพ้ยา N รายการ"); PR 10 makes it editable.
7. **Medicine rows** link to `#/n/meds/:assignmentId` (the board's href is "#"); the sub line is the list's dose line ("เช้า · 1 เม็ด"), without the board's "หลังอาหาร" (the list line does not carry the meal). No period icon column.
8. **Demo:** `?demo=members` (five people: one self-managed, one without a birth year or medicine, one taken out). Every list demo and Home demo name also works on these pages; a demo reads and writes nothing, and its removals are not kept when the page changes.
9. Test-only links: `?open=removed` (list), `?sheet=remove` (detail, edit), `?sheet=avatars` (edit).
10. `check-overflow`: 11 routes and 7 pressed scenarios added (nothing removed).

### Differences from the boards
- **Insurance** (boards #12 and #14 show "ประกันสุขภาพ / ประกันอุบัติเหตุ" free text): not built, no rows and no fields. The schema has `coverage {type, company?}` (M4 PR 1); insurance / coverage is left to PR 10.
- Left out because they have no destination: the "ประวัติการปรับยา" row and the "สั่งยาที่ใกล้หมด" button of the medicines card.
- The medicine rows link (item 7); "แชร์ให้แพทย์" stays faded ComingSoon (PR 15), as asked.

### Missing tokens
None. Board colours map to existing tokens: #E4F0FE `--color-primary-tint`, #005FD6 `--color-primary-ink`, #013073 `--color-navy`, #5F6368 `--color-ink-muted`, #C5221F `--color-error-ink`, #E3E8EF `--color-border`, white text on blue is the literal `#fff` as on the other pages.


## M4 PR 14 — settings (list of 5 groups and their pages)

### Boards used
- **ตั้งค่า (list)** and **ตั้งค่า > การเตือน** (canvas Settings.dc / SettingsReminders.dc). Both boards use old v2 colours and fixed px, so they were rebuilt with v3 tokens and the v3 page frame (band header, 44px round back, `--fs` text, 48px chips, bottom menu).
- Built **without a board**, from the same card / row / chip looks: ขนาดตัวอักษร (`#/n/settings/font`), การสั่งยาและร้านค้า (`/order`), เกี่ยวกับ JudYa (`/about`). ข้อมูลและสำรอง (`/data`) is the existing page, unchanged except that its back button always goes to `#/n/settings`.

### Own decisions
1. **Routes:** `#/n/settings` (list), `/font`, `/reminders`, `/order`, `/about`, `/data`. The bottom-menu "ตั้งค่า" tab goes to `#/n/settings` and is current on every one of them. Demo names (`?demo=...`, Home / list / shops demos) work on all pages and are carried in the links; a demo writes nothing and reads no storage.
2. **One tap = one `saveRoot`.** The page takes the new root only if the write worked; otherwise it shows "บันทึกไม่ได้ ข้อมูลเดิมยังอยู่" and keeps the old chip. `updateSetting` (domain/v3/settingsPage.ts) validates with the schema first.
3. **Chip not in the list** (e.g. 45 days from a backup or an older app): shown as an extra chosen chip "45 วัน" in its place (sorted), so the chosen value is always visible. Not an error.
4. **Chosen chip / size row** = check icon + word + `aria-pressed` (never colour alone). Chip groups have `role="group"` named by the card title, because "30 วัน" appears on two cards.
5. **Font size** is stored only in `root.settings.fontSize` (normal / medium / large); applying is the existing `data-fs` mechanism (`applyFontSize`), and only after the write worked. At start `initFontSizeFromHouse()` (main.tsx) lets a readable house decide; with no house (or an unreadable one) the old key `judya.fontsize` is still read as before, so the overflow script keeps working. The v3 pages **never write** `judya.fontsize`. Consequence: a person who chose กลาง/ใหญ่ under the old key and already has a v3 house now starts at the house value (ปกติ by default) until they choose again.
6. **Font page samples** show "ยาของคุณแม่ เช้า 1 เม็ด หลังอาหาร" at the size each row names (16px × the `--fs` number of that size), whichever size is on now.
7. **ข้อความสั่งยา card is read-only.** Nothing in the code edits `settings.orderTemplate`, and the order message does not read it (the text has a fixed shape in `orderMessage.ts`). The card shows the stored text, or "ใช้ข้อความมาตรฐาน" when empty. **Open question for the owner:** should the template be editable, or should the field be dropped? Until then a non-empty stored template would be shown but not used.
8. **About sentence "ข้อมูลทั้งหมดอยู่ในเครื่องนี้เท่านั้น ไม่ส่งออกไปที่ไหน"** was checked: `src` has no `fetch`, XHR, beacon or WebSocket call; the only network use is the service-worker update check (no user data). The sentence is true and was written as asked. Version shown = the number part of `__APP_VERSION__` (from package.json).
9. The list's backup line uses `backupStatus` of the data page ("สำรองล่าสุด 20 ต.ค. 2569" / "ยังไม่เคยสำรอง").
10. `check-overflow`: 12 routes and 5 pressed scenarios added (nothing removed).

### Differences from the boards
- Header has the v3 band and a round back button; the list has no back (it is a tab). Colours, shadow, divider and nav sizes are the v3 tokens, not the board's v2 values (board section 4).
- Icons: the boards' picture icons are replaced by the existing icon set (`expiry-alert`, `order`, `backup`, `shops`, `order-template`, `restock`) and two small inline glyphs (A A, info).
- Home still links straight to the data page for its backup banner; this was not changed.

### Missing tokens
None.


## M4 PR 10 — allergy, treatment rights, side effects

**No board in the M4 canvas: built with existing components, decided by the team lead overnight, owner to check.** Text and layout follow `canvas4/allergy.md` (only the old static line existed) and the spec of the PR. Domain `src/domain/v3/allergy.ts` (allergy items, the three states, coverage, side effects, the add-medicine warning; 19 tests). Screens: `pages/v3/AllergyV3.tsx` + `AllergyBlock.tsx` (route `#/n/members/:id/allergy`), the allergy card and the coverage row on the member page, the coverage card on the member edit form, the side-effects card on the medicine page.

### Safety rules (all have tests)
- **S1** unknown = exactly "ยังไม่ได้บันทึกข้อมูลการแพ้ยา"; the words "ไม่แพ้" / "ไม่มีประวัติแพ้" are never in the unknown state card (tested on the allergy page and on the whole member page).
- **S2** `none_confirmed` = "ยืนยันแล้วว่าไม่มีประวัติแพ้ยา (บันทึก <วันที่สั้น>)". Only `confirmNoAllergy` makes it, only from `unknown`, only from the button "ยืนยันว่าไม่มีประวัติแพ้ยา" + the confirm sheet. Date = Thai date of the save.
- **S3** `listed`: red-tint block (`--color-error-tint`) with the warning icon and the word "แพ้ยา" + each drug and reaction. First item switches unknown / none_confirmed to listed. Deleting the last item gives `unknown` (the delete question says so), never `none_confirmed`.
- **S4** warning "ระวัง: <ชื่อ> มีบันทึกแพ้ยา <ยา> (<อาการ>) ตรวจกับแพทย์หรือเภสัชกรก่อน" in the add-medicine step 1 (after "ยานี้ของใคร") and on the edit-medicine name. A warning only; saving and "ถัดไป" stay allowed.
- **S5** the coverage form has only the type pills and one company box; the schema is strict. Tested.

### Own decisions
1. **Match rule for S4:** case and spaces ignored, either name contains the other, and both at least 3 letters (the rule of `allergyHits` in calc.ts; the spec's rule alone would match one letter against everything).
2. **Stop link:** the link "บันทึกในหัวข้อการแพ้ยาของ<name>" is shown on the medicine page whenever the last stop of that medicine has reason "แพ้ยา" or "ใช้ยาไม่ได้ / ผลข้างเคียง" (the app has two reasons, the board's "แพ้ยา / ผลข้างเคียง" is one). It is derived from the history, so it stays after a reload. It opens `#/n/members/:id/allergy?sheet=add&drug=&symptom=` (drug = medicine name without strength, symptom = the stop note). Nothing is saved until the person presses "บันทึก".
3. **Treatment rights REPLACE the board's two free-text insurance fields** ("ประกันสุขภาพ" / "ประกันอุบัติเหตุ"), as decided in M4 PR 1 (schema `coverage {type, company?}`). **Difference from the boards: ask the owner.** Pills: บัตรทอง, ประกันสังคม, ข้าราชการ, ประกันเอกชน, จ่ายเอง, อื่นๆ, "ไม่ระบุ" (removes it). The company box shows only for ประกันเอกชน, kept only then and only when not empty. `updateMember` got an optional third argument (left out = coverage unchanged); one save for the whole form.
4. **Allergy edit** is separate from the member edit form (own page, one save per action: add, edit, delete, confirm, cancel confirmation). The member page card is a link (chevron) showing the state and the listed drugs.
5. **Side effects:** a card with "แก้" and a sheet (textarea, counter in UTF-16 units like the 500 limit); empty text removes the field; saving writes no MedEvent and does not touch the history. Shown for active and stopped medicines, after the history card.
6. **Demo `members`** now shows each state: คุณแม่ confirmed + private insurance with a long company, พี่ชาย two listed drugs (one 60 letters), คุณลุง social security.
7. Test links: `?sheet=add|confirm` (+ `&drug=` `&symptom=`) on the allergy page, `?sheet=effects` on the medicine page.
8. `check-overflow`: routes and pressed scenarios added (nothing removed): allergy page in 3 states, add and confirm sheets, delete question, member page with each state, coverage form, side-effect card and sheet, add-medicine warning, the stop link.

### Not built
- Allergy is not shown on Home or in the order message; the doctor summary (PR 15) will read `allergies` itself.

## M4 PR 15a — summary for the doctor (text only)

**No board in the M4 canvas shows the summary: content comes from the owner's step 3.4 decisions, text only (no picture, no board), decided by the team lead, owner to check.** Domain `src/domain/v3/doctorSummary.ts` (tests first, `doctorSummary.test.ts`); page `pages/v3/SummaryV3.tsx` (route `#/n/members/:id/summary`); entries: member page button and the Home tile.

### Content (fixed order)
1. "สรุปยาของ <name>", then "อายุ N ปี · ข้อมูล ณ <date>" (no age part when there is no birth year).
2. "การแพ้ยา:" — always second. Listed: "- <drug>: <reaction>" per item. Confirmed none: "ไม่มีประวัติแพ้ยาที่ทราบ (ยืนยันเมื่อ <date>)". Unknown: "ยังไม่ได้บันทึกข้อมูลการแพ้ยา โปรดสอบถามผู้ป่วยหรือญาติ" (tested: never "ไม่แพ้ยา", "ไม่มีประวัติแพ้", "ไม่พบ").
3. "สิทธิ์รักษา: …" only when set. 4. "ยาที่ใช้อยู่ (N รายการ)" with วิธีกิน (the same words as the medicine page), เริ่ม, ผลข้างเคียง when recorded. 5. "การปรับยาล่าสุด": last 3 adjust / stop / resume of this member's medicines, newest first. 6. "ยาที่หยุดใน 90 วันที่ผ่านมา" (90 days included; omitted when none). 7. Footer sentence from step 3.4.
- No medicine in use and none stopped within 90 days: the page says "ยังไม่มียาให้สรุป", no text box, no buttons.

### Own decisions
1. **Screen:** the text is in a textarea; editing is free and is NOT saved anywhere (no storage write; "คืนค่าข้อความเดิม" appears once edited). "คัดลอกข้อความ" / "เปิด LINE" reuse the order message's `copyText`, toasts, `lineLink` and the long-message LINE warning (the page shows the warning line under the text and a toast on LINE).
2. **Wording of the lines** that the spec left open: stop = "หยุดยา (เหตุผล <reason>[, อาการ <symptom>])" (reason "อื่น ๆ" shows its note); a stopped medicine with no stop event is left out of the 90-day list (as in step 3.4); the medicine is written with its strength.
3. **Member page button:** a link when the summary has something to say (a medicine in use or stopped within 90 days); otherwise a faded button (aria-disabled) with the line "ยังไม่มียาให้สรุป".
4. **Home tile (owner decision d6):** several members open the sheet "สรุปยาของใคร" (avatar, name, "ยา N รายการ" = medicines in use; members with 0 are listed too and open the "ยังไม่มียาให้สรุป" page); exactly one member goes straight to that summary; none links to add a member (the tile is shown only on a ready Home, so that case is for safety). `?sheet=doctor` opens the sheet (test link). The list is built in the domain (`doctorPeople`) and given to `HomeView` by the page, so `home.ts` is unchanged.
3b. Small changes elsewhere: `historyRow` (medDetail.ts) and `copyText` (OrderMessage.tsx) are now exported, nothing else changed in them. Two old Home / member tests turned round (the tile and the button are no longer "coming soon").
4. `check-overflow`: routes and scenarios added only (summary normal, with allergies, no medicines, missing member, 3000-letter text, edited text, Home picker sheet).

### Not built
- No picture, PDF or print; no way to save the edited text; the allergy page is not linked from the summary.

## Owner fixes 1 ธ.ค. 2569 — fix schedule, delete medicine, order unit, address, "ดูข้อความสั่งยา"

Owner reports: (1) a schedule typed wrongly from the start could only be changed as a dose change; (2) no way to delete a medicine; (3) the order page offered a strip medicine in เม็ด; (4) the address typed for the recipient was not in the message; (5) "ดูข้อความสั่งยา" seemed to do nothing. No board for these; built with existing parts.

Decided on my own (please check):
1. **แก้วิธีกินที่ใส่ผิด**: a new row in the pencil sheet (active meal-schedule medicines only) opens the dose page with `?fix=1`: title "แก้วิธีกินที่ใส่ผิด", no reason card, saves only `assignment.schedule` (`applyScheduleFix`): no MedEvent, the stock is not recounted, so days left are worked out again as if the right schedule had been there since the stock was counted. Flash "แก้วิธีกินแล้ว".
2. **ลบยานี้**: red button in the pencil sheet, then a confirm sheet ("ลบแล้วกู้คืนไม่ได้ … ถ้าแค่ไม่กินแล้ว ให้กด หยุดยานี้"). `deleteMedication` removes the assignment and its events; the medicine row and its remembered prices go only when nobody else uses that medicine. **Refused when the medicine is on any order** (the order would point to nothing): message tells the owner to use "หยุดยานี้". After delete: back to the list with "ลบยาแล้ว".
3. **Order start unit** (no remembered price): tablet / capsule start in แผง (strip pack), กล่อง (box pack: strips × per strip), ขวด (bottle); sachets in กล่อง. No pack → the medicine unit as before. A remembered price still wins.
4. **Address in the message**: shown for a delivery shop **and when no shop is chosen yet**; a pick-up shop still shows "มารับเองค่ะ" instead.
5. **ดูข้อความสั่งยา**: cause — it scrolled to the card, which is often already on screen (page at the bottom), so nothing moved. Now it centres the message text, puts the focus on it and shows a short blue frame (no animation with reduced motion).

### Owner fix 3 ธ.ค. 2569 — saving an order with no shop chosen
- The owner ticked medicines but could not save the order: "บันทึกว่าสั่งแล้ว" only appeared once a shop was chosen, with no hint. Now, with no shop chosen, the message card says to pick a shop first (`PICK_SHOP_TEXT`), and the button scrolls to the shop comparison. An order still needs a shop (unchanged data rule).

### Owner fix 4 ธ.ค. 2569 — finding the waiting orders (receiving adds stock)
- The owner could not find the order history (an unlabeled clock icon) and thought "บันทึกว่าสั่งแล้ว" had added stock. Stock still goes up only on receiving (unchanged rule); what changed is how easy receiving is to find:
  - The clock icon is replaced by two named tabs on the order page: "สั่งยา" and "ใบสั่งและประวัติ" (with "รอรับ N" when orders wait).
  - A "รอรับของ N ใบ" card sits on top of the order list; each waiting order has its own "รับของแล้ว" / "รับของที่เหลือ" button straight to the receiving screen.
  - Home shows "มียารอรับ N ใบสั่ง" under today's medicines: one order opens its receiving screen, more open the history.
  - The toast after booking now names the next step (`BOOKED_TOAST`).
- Also done (same day): the "สั่งแล้ว รอรับ" badge is a link to receiving that order (`waitingOrderFor`); the "เติมสต็อก" sheets (medicine and house item) show `OnOrderNote` when the medicine is on a waiting order: a warning about counting twice and a link to receive from the order. Refilling by hand still works (bought elsewhere).

### Owner fix 4 ธ.ค. 2569 — picking the order day and the day the medicine came
- The owner ordered on one day and entered it in the app two days later. Now:
  - "สั่งแล้วใช่ไหม" has "วันที่สั่ง" (empty = today; no future day; at most 60 days back, `pickDay.ts`). An earlier day is saved as noon Bangkok time.
  - The receiving screen has "วันที่ได้ยา". `receiveOrder(..., receivedOn)` adds the stock on that day (countedOn = that day), so the days after are used up by the normal count. It is never before the day the stock was last counted.
  - A receipt day before the order's day moves the order to that day (the order was entered late).
- Why it matters: when the old stock had run out before the late entry, adding today would overstate the stock.

### Owner request 4 ธ.ค. 2569 — monthly medicine spending
- "ค่ายารายเดือน" card on top of "ใบสั่งและประวัติ" (`spending.ts`, `SpendSummary.tsx`). Month arrows; total; a row per person (tap = the medicines and amounts), then "ยาใช้ร่วมกันและอื่น ๆ", then "ค่าส่ง".
- Rules chosen (owner may change):
  - Only what came counts: received × unit price of received / partial orders.
  - The month is the order day.
  - A medicine for several people is split by their share.
  - House items and typed medicines are shared.
  - Lines without a price are not added; the card says how many.

## Feeding plan (19 ธ.ค. 2569)

- Owner's routine: suction 30 min before each feed, feed 1 h, head raised 1 h after; feeds 08 12 16 20. All of these are settings.
- First feed at another time: the others keep their usual distance from it. A late feed pushes the rest.
- Outing (appointment time, travel minutes, home time): a feed whose steps touch the time away moves earlier so the head-raised hour ends when they leave, if it stays at least the minimum gap (default 4 h) after the previous feed and not before 05:00. Otherwise it waits: suction on arriving home, feed 30 min later. A first feed already started is never moved; the page warns instead.
- Minimum gap 4 h is Claude's assumption; the owner was asked to check it with the nurse.
- Only today and the 14 days before are kept. No reminders (the web app cannot ring when closed).
