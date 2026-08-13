// Autopilot helpers — deterministic synchronous random scopes for ?demo playback.

export type DemoRandom = () => number;

export function createSeededRandom(seed: number): DemoRandom {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function runWithDemoRandom<T>(random: DemoRandom, action: () => T): T {
  const nativeRandom = Math.random;
  Math.random = random;
  try {
    return action();
  } finally {
    Math.random = nativeRandom;
  }
}
