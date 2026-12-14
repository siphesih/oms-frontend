import { useEffect, useRef, useState } from 'react';
import { IconCaretDown, IconCheck, IconSliders } from './Icons';
import styles from './PillMenu.module.css';
import ui from '../styles/ui.module.css';

export interface PillOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  icon: 'sliders' | 'caret';
  options: PillOption<T>[];
  value: T;
  onChange(value: T): void;
  // A non-default choice is in use: shows the small accent dot
  active?: boolean;
}

// A grey pill (Filter, Sort) that opens a short list of choices below it
export function PillMenu<T extends string>({ label, icon, options, value, onChange, active = false }: Props<T>) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Close on a click outside or on Escape
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = options.find((o) => o.value === value);

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={ui.pill}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? ''}`}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        {icon === 'sliders' ? <IconSliders size={18} /> : <IconCaretDown />}
        {active && <span className={ui.pillDot} />}
      </button>
      {open && (
        <div className={styles.menu} role="menu" aria-label={label}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="menuitemradio"
              aria-checked={o.value === value}
              className={o.value === value ? `${styles.item} ${styles.selected}` : styles.item}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              <span>{o.label}</span>
              {o.value === value && <IconCheck size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
