// Orders still waiting for medicine, shown on top of the order list (owner fix 4 ธ.ค. 2569: the history behind a clock icon was not found,
// so receiving, the step that adds stock, was missed). Each has its own "รับของแล้ว" button straight to the receiving screen.
import { ClockIcon, WarningIcon } from '../../components/icons';
import { orderDateText, stillWaiting } from '../../domain/v3/orderHistory';
import type { Order } from '../../domain/v3/schema';
import styles from './OrderWaiting.module.css';

export interface OrderWaitingProps {
  orders: readonly Order[];
  onReceive: (orderId: string) => void;
}

export function OrderWaiting({ orders, onReceive }: OrderWaitingProps) {
  if (orders.length === 0) return null;
  return (
    <section className={styles.card} aria-labelledby="order-waiting-title">
      <h2 id="order-waiting-title" className={styles.title}>
        <ClockIcon />
        รอรับของ {orders.length} ใบ
      </h2>
      <p className={styles.hint}>ได้ยาแล้ว กด "รับของแล้ว" สต็อกยาจะเพิ่มให้</p>
      <ul className={styles.list}>
        {orders.map((o) => {
          const partial = o.status === 'partial';
          return (
            <li key={o.id} className={styles.row}>
              <div className={styles.text}>
                <p className={styles.shop}>{o.shopName}</p>
                <p className={styles.small}>
                  สั่งเมื่อ {orderDateText(o)} · {o.lines.length} รายการ
                </p>
                {partial && (
                  <p className={styles.chip}>
                    <WarningIcon />
                    รับแล้วบางส่วน ยังรอ {stillWaiting(o)} รายการ
                  </p>
                )}
              </div>
              <button type="button" className={styles.receive} onClick={() => onReceive(o.id)} aria-label={`รับของแล้ว ใบสั่งจาก${o.shopName}`}>
                {partial ? 'รับของที่เหลือ' : 'รับของแล้ว'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
