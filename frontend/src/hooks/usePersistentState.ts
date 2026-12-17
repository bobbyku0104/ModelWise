import { useEffect, useState } from 'react'

/**
 * useState that is saved to localStorage. Storage can be unavailable (private mode, blocked
 * cookies), so every access is wrapped and the app keeps working with the initial value.
 */
export function usePersistentState<T>(key: string, initial: () => T, restore: (raw: unknown) => T | null) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      return (stored && restore(JSON.parse(stored))) || initial()
    } catch {
      return initial()
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage full or blocked: the form still works, it just won't survive a reload.
    }
  }, [key, value])

  return [value, setValue] as const
}
