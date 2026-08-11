import { useEffect, useState } from 'react';

/**
 * A clock that re-renders on an interval.
 *
 * Hearts refill with time rather than with an event, so anything showing them
 * needs a reason to re-render. One minute is fine: the refill countdown is
 * displayed to the minute.
 */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
