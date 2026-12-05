import { initials } from '../lib/format.js';

export default function Avatar({ name, src, size = 28, title, ring = false }) {
  const style = {
    width: size,
    height: size,
    fontSize: Math.max(10, Math.round(size * 0.38)),
    ...(ring ? { boxShadow: '0 0 0 2px #fff' } : {}),
  };

  if (src) {
    return (
      <img
        className="avatar"
        src={src}
        alt={name || 'avatar'}
        title={title || name}
        style={{ ...style, borderRadius: '50%', objectFit: 'cover' }}
      />
    );
  }

  return (
    <span
      className="avatar"
      title={title || name}
      aria-hidden="true"
      style={{
        ...style,
        display: 'inline-grid',
        placeItems: 'center',
        borderRadius: '50%',
        background: '#0052CC',
        color: '#fff',
        fontWeight: 600,
        flex: '0 0 auto',
      }}
    >
      {initials(name)}
    </span>
  );
}
