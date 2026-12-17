/**
 * Serializes async work that shares a key within this Node process
 * (for example: issuing certificate numbers, or confirming one payment twice).
 *
 * This protects the single-process Hostinger deployment. If the API is ever scaled to
 * several processes, back these sections with a database lock or unique constraint as well.
 */
const tails = new Map<string, Promise<unknown>>();

export async function withKeyedLock<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = tails.get(key) || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => current);
  tails.set(key, tail);

  await previous.catch(() => undefined);
  try {
    return await work();
  } finally {
    release();
    if (tails.get(key) === tail) tails.delete(key);
  }
}
