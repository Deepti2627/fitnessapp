import { useEffect, useState } from 'react';
import { todayKey } from '@/lib/date';

/** Today's date key, refreshed automatically when the day rolls over. */
export function useToday(): string {
  const [key, setKey] = useState(todayKey);
  useEffect(() => {
    const id = setInterval(() => setKey((k) => (k === todayKey() ? k : todayKey())), 60_000);
    return () => clearInterval(id);
  }, []);
  return key;
}
