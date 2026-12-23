import { useEffect, useState } from 'react';

/** Whole minutes until the deadline, counted down while the page is open. Null without a deadline. */
export function useMinutesLeft(deadline: string | null): number | null {
  const left = () => (deadline ? Math.ceil((new Date(deadline).getTime() - Date.now()) / 60_000) : null);
  const [minutes, setMinutes] = useState(left);
  useEffect(() => {
    const timer = setInterval(() => setMinutes(left()), 15_000);
    return () => clearInterval(timer);
  }, [deadline]);
  return minutes;
}
