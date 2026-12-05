import { useTheme } from '../context/ThemeContext.jsx';

/** The same sun/moon control used in the app navbar, the marketing nav and the auth pages. */
export default function ThemeToggleButton({ className = 'theme-toggle', style }) {
  const { toggleTheme, isDark } = useTheme();

  return (
    <button
      type="button"
      className={className}
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      aria-pressed={isDark}
      style={style}
    >
      <span aria-hidden="true">{isDark ? '\u2600\uFE0E' : '\u263D\uFE0E'}</span>
    </button>
  );
}
