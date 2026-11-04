import { type Clock } from './rate-limiter';

/** Relógio falso: sleep avança o tempo na hora, sem esperar de verdade. */
export function fakeClock(start = 0): Clock & { sleeps: number[]; time: () => number } {
  let t = start;
  const sleeps: number[] = [];
  return {
    sleeps,
    time: () => t,
    now: () => t,
    sleep: async (ms) => {
      sleeps.push(ms);
      t += ms;
    },
  };
}
