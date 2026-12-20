import { useEffect, useState } from 'react';

const STORAGE_PREFIX = 'cognitive-crm:v1:';

export const storageKey = (key: string): string => `${STORAGE_PREFIX}${key}`;

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(storageKey(key));
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
};

/** useState that survives page reloads by mirroring its value into localStorage. */
export const usePersistentState = <T,>(key: string, fallback: T) => {
  const [value, setValue] = useState<T>(() => read(key, fallback));

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey(key), JSON.stringify(value));
    } catch {
      // Storage full or unavailable (private mode): keep working in memory.
    }
  }, [key, value]);

  return [value, setValue] as const;
};

export const clearPersistedState = (): void => {
  Object.keys(window.localStorage)
    .filter((k) => k.startsWith(STORAGE_PREFIX))
    .forEach((k) => window.localStorage.removeItem(k));
};
