const DAY = 24 * 60 * 60_000;

/** Lleva al menos un día sin respuesta: el menú la destaca si es la más antigua. */
export function hasWaitedLong(createdAt: string, now: Date): boolean {
  return now.getTime() - new Date(createdAt).getTime() >= DAY;
}
