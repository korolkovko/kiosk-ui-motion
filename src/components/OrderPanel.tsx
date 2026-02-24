import type { OrderItem } from '../data/types';
import './OrderPanel.css';

interface OrderPanelProps {
  items: OrderItem[];
  isFocused?: boolean;
}

function formatLine(label: string, value: string, total: number): string {
  const dots = '.'.repeat(Math.max(1, total - label.length - value.length));
  return `${label}${dots}${value}`;
}

export default function OrderPanel({ items, isFocused }: OrderPanelProps) {
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="order-panel">
      <div className="order-header">
        <span className="order-title">ORDER</span>
      </div>

      <div className="order-info">
        <div className="order-info-block">
          <p>{formatLine('SHOP', 'ZERO_CULTURE', 35)}</p>
          <p>{formatLine('DATE', '01.01.2026', 35)}</p>
          <p>{formatLine('MANAGER', 'NIKOLAI_KOROLKOV', 35)}</p>
        </div>
      </div>

      <div className="order-items">
        {items.map((item, i) => (
          <p key={i}>{formatLine(item.name.toLowerCase(), `${item.price}₽`, 35)}</p>
        ))}
        <p className="order-total">{formatLine('Total', `${totalPrice}₽`, 35)}</p>
      </div>

      <button className={`order-button ${isFocused ? 'order-button--focused' : ''}`}>
        <span>MAKE ORDER</span>
      </button>
    </div>
  );
}
