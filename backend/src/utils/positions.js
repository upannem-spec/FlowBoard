import { ApiError } from './ApiError.js';

const STEP = 1000;

/**
 * Next free position at the end of a list.
 * Positions are numeric so a card can always be inserted between two others.
 */
export async function nextPosition(db, table, column, value) {
  const { data, error } = await db
    .from(table)
    .select('position')
    .eq(column, value)
    .order('position', { ascending: false })
    .limit(1);

  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);

  const last = data?.[0]?.position ?? 0;
  return Number(last) + STEP;
}

/** Re-numbers the given ids 1000, 2000, 3000 ... in the order supplied. */
export async function renumber(db, table, orderedIds) {
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      db
        .from(table)
        .update({ position: (index + 1) * STEP })
        .eq('id', id)
    )
  );

  const failed = results.find((result) => result?.error);
  if (failed) {
    throw new ApiError(500, 'DB_ERROR', `Could not save the new order (${failed.error.message}).`);
  }
}
