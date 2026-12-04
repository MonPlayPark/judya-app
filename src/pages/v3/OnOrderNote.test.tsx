import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { orderDemoRoot, withDemoWaitingOrder } from '../../domain/v3/orderDemo';
import { waitingOrders } from '../../domain/v3/orderHistory';
import { ON_ORDER_NOTE, OnOrderNote } from './OnOrderNote';

describe('OnOrderNote (refill sheet, owner fix 4 ธ.ค. 2569)', () => {
  it('a medicine on a waiting order: warns about counting twice and links to receiving that order', () => {
    const root = withDemoWaitingOrder(orderDemoRoot('normal'));
    const o = waitingOrders(root)[0]!;
    const src = o.lines.map((l) => l.source).find((s) => s.kind === 'med');
    if (src?.kind !== 'med') throw new Error('demo order has no medicine line');
    render(<OnOrderNote root={root} source={{ kind: 'med', medicationId: src.medicationId }} />);
    expect(screen.getByText(ON_ORDER_NOTE)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^รับของจากใบสั่ง/ })).toHaveAttribute('href', `#/n/order?screen=receive&order=${o.id}`);
  });
  it('a medicine on no open order: nothing', () => {
    const { container } = render(<OnOrderNote root={orderDemoRoot('normal')} source={{ kind: 'med', medicationId: 'none' }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
