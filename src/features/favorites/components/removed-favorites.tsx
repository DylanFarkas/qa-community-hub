"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type RemovedFavorites = {
  /** El tema de cada favorito que se quitó en esta página, por id. */
  removed: ReadonlyMap<number, number>;
  /** Con null se vuelve a guardar. */
  setRemoved: (id: number, themeId: number | null) => void;
};

const RemovedContext = createContext<RemovedFavorites>({
  removed: new Map(),
  setRemoved: () => {},
});

export const useRemoved = () => useContext(RemovedContext);

/** Recuerda lo que se quitó, para deshacerlo y para que el índice cuente bien. */
export function RemovedFavoritesProvider({
  ids,
  children,
}: {
  /** Los que envió el servidor: si ya no envía uno, tampoco lo cuenta. */
  ids: number[];
  children: ReactNode;
}) {
  const [all, setAll] = useState<ReadonlyMap<number, number>>(new Map());
  const removed = new Map([...all].filter(([id]) => ids.includes(id)));

  function setRemoved(id: number, themeId: number | null) {
    setAll((current) => {
      const next = new Map(current);
      if (themeId === null) next.delete(id);
      else next.set(id, themeId);
      return next;
    });
  }

  return <RemovedContext value={{ removed, setRemoved }}>{children}</RemovedContext>;
}
