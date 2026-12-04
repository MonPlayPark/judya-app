// "วันที่สั่ง" / "วันที่ได้ยา": a day that may be earlier than today (owner fix 4 ธ.ค. 2569). Empty = today.
import { WarningIcon } from '../../components/icons';
import { DateField } from '../../components/v3/sheetParts';
import styles from './DayPick.module.css';

export function DayPick({ label, hint, value, onChange, problem }: { label: string; hint: string; value: string; onChange: (v: string) => void; problem: string | null }) {
  return (
    <section className={styles.box} aria-label={label}>
      <p className={styles.label}>{label}</p>
      <DateField label={label} value={value} onChange={onChange} />
      <p className={styles.hint}>{value === '' ? `ยังไม่เลือก = วันนี้ · ${hint}` : hint}</p>
      {problem && (
        <p className={styles.error} role="alert">
          <WarningIcon />
          {problem}
        </p>
      )}
    </section>
  );
}
