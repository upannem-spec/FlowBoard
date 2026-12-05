import { initials } from '../lib/format.js';

export default function Avatar({ name, src, size = 26, title }) {
  const style = { width: size, height: size, fontSize: Math.max(9.5, size * 0.38) };

  if (src) {
    return <img className="avatar" src={src} alt={name || 'avatar'} title={title || name} style={style} />;
  }

  return (
    <span className="avatar" title={title || name} style={style} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
