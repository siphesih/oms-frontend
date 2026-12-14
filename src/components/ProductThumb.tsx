import { IconBox } from './Icons';
import styles from './ProductThumb.module.css';

// The backend has no product images, so every product uses the same placeholder icon
export function ProductThumb({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`${styles.thumb} ${styles[size]}`} aria-hidden="true">
      <IconBox size={size === 'lg' ? 40 : size === 'md' ? 24 : 18} />
    </span>
  );
}
