import { useCallback, useEffect, useRef, useState } from 'react'

/** Loads data. With intervalMs it also re-fetches in the background (no spinner) for live views. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = [], intervalMs?: number) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const fnRef = useRef(fn)
  fnRef.current = fn

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    setLoading(true); setError(null)
    fnRef.current().then(setData).catch((e: Error) => setError(e.message)).finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(run, [run])

  useEffect(() => {
    if (!intervalMs) return
    const id = window.setInterval(() => {
      if (document.hidden) return
      fnRef.current().then((d) => { setData(d); setError(null) }).catch(() => undefined)
    }, intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])

  return { data, error, loading, reload: run }
}
