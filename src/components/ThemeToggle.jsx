import { useAppDispatch } from '../context/AppProvider.jsx';
import styles from './ThemeToggle.module.css';

/** Dispatch-only consumer: the visible icon is switched by CSS from [data-theme]. */
export function ThemeToggle() {
  const dispatch = useAppDispatch();

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-label="Toggle theme"
      onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
    >
      <span className={styles.moon} aria-hidden="true">☾</span>
      <span className={styles.sun} aria-hidden="true">☀</span>
    </button>
  );
}
