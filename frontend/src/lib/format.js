/* Board colours, priorities and date helpers. */

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export const LABEL_COLORS = {
  red: '#DE350B',
  orange: '#FF8B00',
  yellow: '#F4D03F',
  green: '#36B37E',
  blue: '#0052CC',
  purple: '#6554C0',
};

export const LABEL_NAMES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];

/** Six board backgrounds. `key` is what gets stored in boards.background. */
export const BOARD_COLORS = {
  blue: { base: '#0079BF', dark: '#026AA7', name: 'Blue' },
  green: { base: '#519839', dark: '#4A8B33', name: 'Green' },
  orange: { base: '#D29034', dark: '#B87E2C', name: 'Orange' },
  red: { base: '#B04632', dark: '#9B3D2B', name: 'Red' },
  purple: { base: '#89609E', dark: '#7A548D', name: 'Purple' },
  grey: { base: '#838C91', dark: '#737C80', name: 'Grey' },
};

/** Older boards stored pastel names; map them onto the six current colours. */
const LEGACY = {
  sand: 'orange',
  sage: 'green',
  mist: 'blue',
  clay: 'red',
  lilac: 'purple',
  stone: 'grey',
  ocean: 'blue',
  sunset: 'orange',
  forest: 'green',
  grape: 'purple',
  slate: 'grey',
  candy: 'red',
};

export function boardColor(name) {
  const key = BOARD_COLORS[name] ? name : LEGACY[name] || 'blue';
  return BOARD_COLORS[key];
}

export function boardColorKey(name) {
  return BOARD_COLORS[name] ? name : LEGACY[name] || 'blue';
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function shortDate(value) {
  if (!value) return '';
  const date = new Date(value + (String(value).length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function relativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return minutes + 'm ago';
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours + 'h ago';
  const days = Math.round(hours / 24);
  if (days < 30) return days + 'd ago';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function isOverdue(dueDate, isDone) {
  if (!dueDate || isDone) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(dueDate + 'T00:00:00') < today;
}
