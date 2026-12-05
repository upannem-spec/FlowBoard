/**
 * Pure helpers for card ordering. Kept free of React so they can be unit
 * tested: the drag-and-drop handler is the part most likely to corrupt state,
 * and this is where the maths lives.
 */

export const STEP = 1000;

/** Groups cards by list id and sorts each list by position. */
export function groupByList(cards = [], lists = []) {
  const map = new Map();
  lists.forEach((list) => map.set(list.id, []));

  cards.forEach((card) => {
    if (!map.has(card.list_id)) map.set(card.list_id, []);
    map.get(card.list_id).push(card);
  });

  map.forEach((group) => group.sort((a, b) => Number(a.position) - Number(b.position)));
  return map;
}

/**
 * Moves a card to `toIndex` inside `toListId` and renumbers both affected lists
 * 1000, 2000, 3000 … Returns a new array; never mutates the input.
 */
export function moveCardInList(cards, cardId, toListId, toIndex) {
  const moving = cards.find((card) => card.id === cardId);
  if (!moving) return cards;

  const fromListId = moving.list_id;
  const without = cards.filter((card) => card.id !== cardId);

  const destination = without
    .filter((card) => card.list_id === toListId)
    .sort((a, b) => Number(a.position) - Number(b.position));

  const index = Math.max(0, Math.min(toIndex, destination.length));
  const moved = { ...moving, list_id: toListId };
  destination.splice(index, 0, moved);

  const positions = new Map();
  destination.forEach((card, i) => positions.set(card.id, (i + 1) * STEP));

  if (fromListId !== toListId) {
    const source = without
      .filter((card) => card.list_id === fromListId)
      .sort((a, b) => Number(a.position) - Number(b.position));
    source.forEach((card, i) => positions.set(card.id, (i + 1) * STEP));
  }

  return without
    .map((card) => (positions.has(card.id) ? { ...card, position: positions.get(card.id) } : card))
    .concat({ ...moved, position: positions.get(moved.id) });
}

/** Total checklist progress for a card, used by the card face. */
export function checklistProgress(checklists = [], cardId) {
  const items = checklists.filter((c) => c.card_id === cardId).flatMap((c) => c.items || []);
  return { done: items.filter((i) => i.is_completed).length, total: items.length };
}
