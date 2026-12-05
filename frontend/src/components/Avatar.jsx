const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({ name, src, size = 34, title }) {
  const label = initials(name);
  const color = COLORS[(label.charCodeAt(0) || 0) % COLORS.length];

  if (src) {
    return (
      <img
        className="avatar"
        src={src}
        alt={name || 'avatar'}
        title={title || name}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className="avatar avatar-initials"
      title={title || name}
      style={{ width: size, height: size, background: color, fontSize: Math.max(11, size * 0.38) }}
    >
      {label}
    </span>
  );
}
