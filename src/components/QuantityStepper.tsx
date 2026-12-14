import { IconMinus, IconPlus } from './Icons';
import styles from './QuantityStepper.module.css';

interface Props {
  value: number;
  max: number;
  onChange(value: number): void;
  label: string;
}

// − [n] + control. Going below 1 is left to the caller (the cart treats 0 as "remove").
export function QuantityStepper({ value, max, onChange, label }: Props) {
  return (
    <div className={styles.stepper} role="group" aria-label={`Quantity for ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Decrease quantity">
        <IconMinus size={14} />
      </button>
      <span className={styles.value} aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <IconPlus size={14} />
      </button>
    </div>
  );
}
