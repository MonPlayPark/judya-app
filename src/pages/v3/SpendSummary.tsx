// "ค่ายารายเดือน" on the order history (owner request 4 ธ.ค. 2569): how much was spent on medicine in a month, and for whom.
import { useMemo, useState } from 'react';
import { ChevronRightIcon, InfoIcon } from '../../components/icons';
import { baht } from '../../domain/v3/orderShops';
import type { Root } from '../../domain/v3/schema';
import { monthLabel, monthSpend, spendMonths } from '../../domain/v3/spending';
import styles from './SpendSummary.module.css';

export function SpendSummary({ root }: { root: Root }) {
  const months = useMemo(() => spendMonths(root), [root]);
  const [index, setIndex] = useState(0);
  const month = months[Math.min(index, months.length - 1)];
  const spend = useMemo(() => (month ? monthSpend(root, month) : null), [root, month]);

  return (
    <section className={styles.card} aria-labelledby="spend-title">
      <h2 id="spend-title" className={styles.title}>
        ค่ายารายเดือน
      </h2>
      {!spend || !month ? (
        <p className={styles.muted}>ยังไม่มีค่ายา จะขึ้นเมื่อรับของจากใบสั่งที่มีราคาแล้ว</p>
      ) : (
        <>
          <div className={styles.monthRow}>
            <button type="button" className={styles.arrow} aria-label="เดือนก่อน" disabled={index >= months.length - 1} onClick={() => setIndex(index + 1)}>
              <span className={styles.flip}>
                <ChevronRightIcon />
              </span>
            </button>
            <p className={styles.month} aria-live="polite">
              {monthLabel(month)}
            </p>
            <button type="button" className={styles.arrow} aria-label="เดือนถัดไป" disabled={index <= 0} onClick={() => setIndex(index - 1)}>
              <ChevronRightIcon />
            </button>
          </div>
          <p className={styles.total}>{baht(spend.total)}</p>
          <p className={styles.muted}>จาก {spend.orders} ใบสั่ง</p>
          <ul className={styles.groups}>
            {spend.groups.map((g) => (
              <li key={g.key}>
                <details className={styles.group}>
                  <summary className={styles.summary}>
                    <span className={styles.name}>{g.name}</span>
                    <span className={styles.amount}>{baht(g.amount)}</span>
                    <span className={styles.more}>
                      <ChevronRightIcon />
                    </span>
                  </summary>
                  <ul className={styles.items}>
                    {g.items.map((i) => (
                      <li key={i.name} className={styles.item}>
                        <span className={styles.itemName}>{i.name}</span>
                        <span>{baht(i.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
            {spend.shipping > 0 && (
              <li className={styles.plain}>
                <span className={styles.name}>ค่าส่ง</span>
                <span className={styles.amount}>{baht(spend.shipping)}</span>
              </li>
            )}
          </ul>
          {spend.unpriced > 0 && (
            <p className={styles.note} role="note">
              <InfoIcon />
              ยังไม่รวม {spend.unpriced} รายการที่ไม่มีราคา ใส่ราคาได้ตอนรับของ
            </p>
          )}
          <p className={styles.muted}>นับเฉพาะยาที่รับของแล้ว ยาที่หลายคนใช้แบ่งตามจำนวนที่แต่ละคนใช้ กดชื่อเพื่อดูรายการยา</p>
        </>
      )}
    </section>
  );
}
