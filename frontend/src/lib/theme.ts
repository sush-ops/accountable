import {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  type Dispatch,
  type SetStateAction,
} from 'react'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const listeners = new Set<Dispatch<SetStateAction<Theme>>>()

function readStored(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readStored)

  useEffect(() => {
    listeners.add(setTheme)
    return () => {
      listeners.delete(setTheme)
    }
  }, [])

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // localStorage unavailable (e.g. test environments)
    }
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light'
      listeners.forEach((fn) => {
        if (fn !== setTheme) fn(next)
      })
      return next
    })
  }, [])

  return { theme, toggleTheme }
}
