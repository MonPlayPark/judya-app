// In a "เติมสต็อก" sheet: when the medicine is still on an open order, says to receive it from the order instead, or the stock is counted twice
// (owner fix 4 ธ.ค. 2569). Only a note and a link; refilling by hand still works (e.g. bought somewhere else).
import { WarningIcon } from '../../components/icons';
import { waitingOrderFor, type WaitKey } from '../../domain/v3/orderLines';
import type { Root } from '../../domain/v3/schema';
import styles from './OnOrderNote.module.css';

export const ON_ORDER_NOTE = 'ยานี้มีใบสั่งที่รอรับอยู่ ถ้ายาที่ได้มาคือของใบสั่งนี้ ให้กดรับของจากใบสั่งแทน ไม่อย่างนั้นสต็อกจะถูกนับซ้ำ';

export function OnOrderNote({ root, source }: { root: Root; source: WaitKey }) {
  const order = waitingOrderFor(root, source);
  if (!order) return null;
  return (
    <div className={styles.box} role="note">
      <p className={styles.text}>
        <WarningIcon />
        {ON_ORDER_NOTE}
      </p>
      <a className={styles.link} href={`#/n/order?screen=receive&order=${encodeURIComponent(order.id)}`}>
        รับของจากใบสั่ง ({order.shopName})
      </a>
    </div>
  );
}
