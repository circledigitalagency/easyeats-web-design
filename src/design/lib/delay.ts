/** Simulated network latency for mock services. */
export const delay = (ms = 350) => new Promise<void>((r) => setTimeout(r, ms));
