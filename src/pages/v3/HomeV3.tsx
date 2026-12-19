// The v3 Home screen (M4 PR 4): view only. All decisions come from `buildHome` (src/domain/v3/home.ts); the page that
// owns the data and the clock is HomeV3Page. Places with no destination yet use <ComingSoon>.
import { useState } from 'react';
import { useRoute } from '../../router';
import { Sheet } from '../../components/v3/Sheet';
import type { DoctorPerson } from '../../domain/v3/doctorSummary';
import { CheckIcon, ChevronRightIcon, WarningIcon, InfoIcon, PlusIcon } from '../../components/icons';
import { EveningIcon, MorningIcon, NightIcon, NoonIcon } from '../../components/v3/PeriodIcons';
import { V3Nav } from '../../components/v3/V3Nav';
import { PERIOD_LABEL, type CareItem, type DoseRow, type HomeModel, type Period } from '../../domain/v3/home';
import { avatarUrl, iconUrl } from '../../visual';
import mascotUrl from '../../assets/visual/mascot/pharmacist-clipboard.svg?url';
import styles from './HomeV3.module.css';

export interface HomeViewProps {
  model: HomeModel;
  demo: boolean;
  /** Readable text when the last tick could not be saved; null = nothing to report. */
  saveError: string | null;
  /** The members of the "แชร์ให้แพทย์" tile (from the house). */
  doctorPeople?: readonly DoctorPerson[];
  onPick: (personId: string) => void;
  onToggle: (key: string) => void;
  /** '' or '?demo=...' added to links, so a demo stays a demo on the next page. */
  linkSuffix?: string;
}

const PERIOD_ICON: Record<Period, (p: { size?: number }) => JSX.Element> = {
  morning: MorningIcon,
  noon: NoonIcon,
  evening: EveningIcon,
  bedtime: NightIcon,
};

/** The brand mark only (no word): public/icons/judya-mark.svg. */
const LOGO_URL = `${import.meta.env.BASE_URL}icons/judya-mark.svg`;

export function HomeView({ model, demo, saveError, doctorPeople = [], onPick, onToggle, linkSuffix = '' }: HomeViewProps) {
  const addMemberHref = `#/n/members/new${linkSuffix}`;
  const m = model;
  const hero = m.headline.done ? `${styles.hero} ${styles.heroDone}` : styles.hero;
  return (
    <div className={styles.page}>
      {demo && (
        <p className={styles.demo} role="status">
          <InfoIcon />
          โหมดตัวอย่าง ไม่บันทึกข้อมูล
        </p>
      )}

      <header className={hero}>
        <div className={styles.heroText}>
          <div className={styles.greetRow}>
            <img className={styles.logo} src={LOGO_URL} alt="JudYa" />
            <h1 className={styles.greeting}>สวัสดีค่ะ</h1>
          </div>
          <p className={m.headline.done ? `${styles.headline} ${styles.headlineDone}` : styles.headline}>
            {m.headline.done && <CheckIcon />}
            {m.headline.text}
          </p>
          {m.warning &&
            (m.warning.kind === 'backup' ? (
              // The backup reminder is a link to the data and backup page (PR 6c); underlined so it is not only the colour that says "press".
              <a className={`${styles.warning} ${styles.warningLink}`} href={`#/n/settings/data${linkSuffix}`}>
                <WarningIcon />
                <span>{m.warning.text}</span>
              </a>
            ) : (
              <p className={styles.warning}>
                <WarningIcon />
                <span>{m.warning.text}</span>
              </p>
            ))}
          {m.extraWarnings > 0 && <p className={styles.extra}>+{m.extraWarnings} เรื่อง</p>}
          <span className={styles.datePill}>{m.dateText}</span>
        </div>
        <img className={styles.mascot} src={mascotUrl} alt="น้องเภสัชถือคลิปบอร์ด" />
      </header>

      <main className={styles.body}>
        {saveError !== null && (
          <p className={styles.saveError} role="alert">
            <WarningIcon />
            {saveError}
          </p>
        )}
        {m.state !== 'ready' && <StartCard model={m} addMemberHref={addMemberHref} addMedHref={`#/n/meds/new${linkSuffix}`} />}
        {m.showMembers && <MembersCard model={m} onPick={onPick} addMemberHref={addMemberHref} manageHref={`#/n/members${linkSuffix}`} />}
        {m.showToday && <TodayCard model={m} onToggle={onToggle} />}
        {m.showToday && m.waiting.count > 0 && <WaitingCard model={m} linkSuffix={linkSuffix} />}
        {m.care.length > 0 && <CareCard model={m} />}
        {m.showTiles && <Shortcuts people={doctorPeople} linkSuffix={linkSuffix} />}
      </main>

      <V3Nav current="home" />
    </div>
  );
}

function StartCard({ model, addMemberHref, addMedHref }: { model: HomeModel; addMemberHref: string; addMedHref: string }) {
  const memberDone = model.state === 'S1';
  return (
    <section className={`${styles.card} ${styles.cardStart}`} aria-labelledby="start-h">
      <h2 id="start-h" className={styles.heading}>
        เริ่มต้นใช้งาน
      </h2>
      <div className={styles.step}>
        <span className={memberDone ? `${styles.stepNo} ${styles.stepNoDone}` : styles.stepNo} aria-hidden="true">
          1
        </span>
        <span className={styles.stepBody}>
          <span className={styles.stepTitle}>
            เพิ่มสมาชิกคนแรก
            {memberDone && (
              <span className={styles.doneChip}>
                <CheckIcon />
                เสร็จแล้ว
              </span>
            )}
          </span>
          <span className={styles.stepSub}>
            {memberDone ? `${model.firstMemberName ?? ''} · เพิ่มแล้ว` : 'ใครเป็นคนกินยา เช่น พ่อ แม่ หรือตัวคุณเอง'}
          </span>
          {!memberDone && (
            <a className={`${styles.stepButton} ${styles.stepLink}`} href={addMemberHref}>
              <PlusIcon />
              เพิ่มสมาชิก
            </a>
          )}
        </span>
      </div>
      <div className={styles.step}>
        <span className={styles.stepNo} aria-hidden="true">
          2
        </span>
        <span className={styles.stepBody}>
          <span className={styles.stepTitle}>เพิ่มยาตัวแรก</span>
          <span className={styles.stepSub}>ใส่ยาของสมาชิก แล้ว JudYa จะนับวันที่ยาพอใช้ให้</span>
          {memberDone ? (
            <a className={`${styles.stepButton} ${styles.stepLink}`} href={addMedHref}>
              <PlusIcon />
              เพิ่มยา
            </a>
          ) : (
            <span className={styles.locked}>ต้องเพิ่มสมาชิกก่อน</span>
          )}
        </span>
      </div>
    </section>
  );
}

function MembersCard({ model, onPick, addMemberHref, manageHref }: { model: HomeModel; onPick: (id: string) => void; addMemberHref: string; manageHref: string }) {
  return (
    <section className={`${styles.card} ${styles.cardMembers}`} aria-labelledby="members-h">
      <div className={styles.cardHead}>
        <h2 id="members-h" className={styles.headingInline}>
          สมาชิกในครอบครัว
        </h2>
        <a className={styles.manage} href={manageHref}>
          จัดการ
          <ChevronRightIcon />
        </a>
      </div>
      <div className={styles.members}>
        {model.members.map((c) => {
          const selected = c.id === model.selectedId;
          return (
            <button
              key={c.id}
              type="button"
              className={styles.member}
              aria-pressed={selected}
              onClick={() => onPick(c.id)}
            >
              <img className={selected ? `${styles.avatar} ${styles.avatarOn}` : styles.avatar} src={avatarUrl(c.avatar)} alt="" />
              <span className={styles.memberName}>{c.name}</span>
              <span className={selected ? `${styles.memberCount} ${styles.memberCountOn}` : styles.memberCount}>{c.countText}</span>
            </button>
          );
        })}
        <a className={styles.member} href={addMemberHref}>
          <span className={styles.addCell}>
            <span className={styles.addCircle}>
              <PlusIcon />
            </span>
            <span className={styles.memberName}>เพิ่มสมาชิก</span>
          </span>
        </a>
      </div>
    </section>
  );
}

function TodayCard({ model, onToggle }: { model: HomeModel; onToggle: (key: string) => void }) {
  return (
    <section className={`${styles.card} ${styles.cardToday}`} aria-labelledby="today-h">
      <h2 id="today-h" className={styles.heading}>
        ยาของวันนี้ ({model.selectedName})
      </h2>
      {model.selectedRows.length === 0 ? (
        <div className={styles.row}>
          <span className={`${styles.rowIcon} ${styles.rowIconCheck}`}>
            <CheckIcon />
          </span>
          <span className={styles.rowText}>
            <span className={styles.rowName}>วันนี้ไม่มียาที่ต้องกิน</span>
            <span className={styles.rowSub}>{model.selectedName}ไม่มียาตามตารางวันนี้</span>
          </span>
        </div>
      ) : (
        model.selectedRows.map((r) => <DoseLine key={r.key} row={r} onToggle={onToggle} />)
      )}
    </section>
  );
}

function DoseLine({ row, onToggle }: { row: DoseRow; onToggle: (key: string) => void }) {
  const Icon = PERIOD_ICON[row.period];
  return (
    <div className={styles.row}>
      <span className={styles.rowIcon}>
        <Icon />
      </span>
      <span className={styles.rowText}>
        <span className={styles.rowName}>{row.name}</span>
        <span className={styles.rowSub}>
          {PERIOD_LABEL[row.period]} · {row.amountText}
          {row.extra ? ` · ${row.extra}` : ''}
        </span>
      </span>
      <button
        type="button"
        className={row.done ? `${styles.tick} ${styles.tickDone}` : styles.tick}
        aria-pressed={row.done}
        aria-label={`${row.name} ${row.periodLabel} ${row.done ? 'จัดแล้ว แตะเพื่อยกเลิก' : 'รอจัด แตะเพื่อทำเครื่องหมายว่าจัดแล้ว'}`}
        onClick={() => onToggle(row.key)}
      >
        {row.done ? <CheckIcon /> : <span className={styles.circle} aria-hidden="true" />}
        {row.done ? 'จัดแล้ว' : 'รอจัด'}
      </button>
    </div>
  );
}

/** Orders still waiting for medicine: one tap to the receiving screen (one order) or to the waiting list (more). */
function WaitingCard({ model, linkSuffix }: { model: HomeModel; linkSuffix: string }) {
  const { count, firstOrderId } = model.waiting;
  const sep = linkSuffix ? `${linkSuffix}&` : '?';
  const href = count === 1 && firstOrderId ? `#/n/order${sep}screen=receive&order=${firstOrderId}` : `#/n/order${sep}screen=history`;
  return (
    <a href={href} className={`${styles.card} ${styles.waitingCard}`}>
      <img className={styles.orderIcon} src={iconUrl('order')} alt="" />
      <span className={styles.waitingText}>
        <span className={styles.waitingTitle}>มียารอรับ {count} ใบสั่ง</span>
        <span className={styles.waitingSub}>ได้ยาแล้วกดตรงนี้ สต็อกจะเพิ่มให้</span>
      </span>
      <ChevronRightIcon />
    </a>
  );
}

function CareCard({ model }: { model: HomeModel }) {
  return (
    <section className={`${styles.card} ${styles.cardCare}`} aria-labelledby="care-h">
      <div className={styles.cardHead}>
        <img className={styles.careIcon} src={iconUrl('expiry-alert')} alt="" />
        <h2 id="care-h" className={styles.headingInline}>
          ยาที่ต้องดูแล
        </h2>
      </div>
      {model.careShown.map((c) => (
        <CareLine key={c.key} item={c} />
      ))}
      {model.careMore > 0 && <p className={styles.more}>และอีก {model.careMore} รายการ</p>}
      <a href="#/n/order" className={`${styles.orderButton} ${styles.orderLink}`}>
        <img className={styles.orderIcon} src={iconUrl('order')} alt="" />
        สั่งยา
      </a>
    </section>
  );
}

function CareLine({ item }: { item: CareItem }) {
  const bad = item.kind === 'expired' || item.kind === 'out';
  return (
    <div className={styles.careRow}>
      <span className={styles.rowText}>
        <span className={`${styles.rowName} ${styles.careName}`}>{item.name}</span>
        <span className={styles.rowSub}>
          {item.who} · {item.reason}
        </span>
      </span>
      <span className={bad ? `${styles.chip} ${styles.chipBad}` : `${styles.chip} ${styles.chipWarn}`}>
        <WarningIcon />
        {item.chip}
      </span>
    </div>
  );
}

function Shortcuts({ people, linkSuffix }: { people: readonly DoctorPerson[]; linkSuffix: string }) {
  return (
    <div className={styles.tiles}>
      <OrderTile />
      <DoctorTile people={people} linkSuffix={linkSuffix} />
      <MedsTile />
      <FeedTile />
    </div>
  );
}

const summaryHref = (id: string, linkSuffix: string): string => `#/n/members/${encodeURIComponent(id)}/summary${linkSuffix}`;

/** "แชร์ให้แพทย์" (M4 PR 15a, owner decision d6): no member = link to add one; one member = straight to the summary; more = a sheet "สรุปยาของใคร".
 * `?sheet=doctor` opens the sheet (test link). */
function DoctorTile({ people, linkSuffix }: { people: readonly DoctorPerson[]; linkSuffix: string }) {
  const { query } = useRoute();
  const [open, setOpen] = useState(query.get('sheet') === 'doctor');
  const body = (
    <>
      <img className={styles.tileIcon} src={iconUrl('share-doctor')} alt="" />
      <span className={styles.tileText}>
        <span className={styles.tileTitle}>แชร์ให้แพทย์</span>
        <span className={styles.tileSub}>สรุปข้อมูลยา</span>
      </span>
    </>
  );
  const only = people.length === 1 ? people[0] : undefined;
  if (people.length <= 1) {
    const href = only ? summaryHref(only.id, linkSuffix) : `#/n/members/new${linkSuffix}`;
    return (
      <a href={href} className={`${styles.tile} ${styles.tileLink}`}>
        {body}
      </a>
    );
  }
  return (
    <>
      <button type="button" className={`${styles.tile} ${styles.tileLink} ${styles.tileButton}`} onClick={() => setOpen(true)}>
        {body}
      </button>
      {open && (
        <Sheet title="สรุปยาของใคร" onClose={() => setOpen(false)} closeButton>
          <ul className={styles.pickList}>
            {people.map((p) => (
              <li key={p.id}>
                <a className={styles.pickRow} href={summaryHref(p.id, linkSuffix)}>
                  <img className={styles.pickAvatar} src={avatarUrl(p.avatar)} alt="" />
                  <span className={styles.pickText}>
                    <span className={styles.pickName}>{p.name}</span>
                    <span className={styles.pickSub}>{p.medText}</span>
                  </span>
                  <ChevronRightIcon />
                </a>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  );
}

/** A real link to the order page (same card look as the other tiles, no "coming soon"). */
function OrderTile() {
  return (
    <a href="#/n/order" className={`${styles.tile} ${styles.tileLink}`}>
      <img className={styles.tileIcon} src={iconUrl('order')} alt="" />
      <span className={styles.tileText}>
        <span className={styles.tileTitle}>สั่งซื้อยา</span>
        <span className={styles.tileSub}>เปรียบเทียบราคา</span>
      </span>
    </a>
  );
}

/** A shortcut with a page: a real link to the medicine list: a real link to the medicine list (same card look, no "coming soon" badge). */
function MedsTile() {
  return (
    <a href="#/n/meds" className={`${styles.tile} ${styles.tileLink}`}>
      <img className={styles.tileIcon} src={iconUrl('nav-medicines')} alt="" />
      <span className={styles.tileText}>
        <span className={styles.tileTitle}>รายการยา</span>
        <span className={styles.tileSub}>ดูและจัดการยา</span>
      </span>
    </a>
  );
}

/** The tube feeding plan (#/n/feed). With it the four tiles fill a 2 x 2 grid. */
function FeedTile() {
  return (
    <a href="#/n/feed" className={`${styles.tile} ${styles.tileLink}`}>
      <img className={styles.tileIcon} src={iconUrl('today-meds')} alt="" />
      <span className={styles.tileText}>
        <span className={styles.tileTitle}>ตารางฟีด</span>
        <span className={styles.tileSub}>ฟีด ดูดเสมหะ พักหัว</span>
      </span>
    </a>
  );
}
