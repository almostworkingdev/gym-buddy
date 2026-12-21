export async function healthAvailable(): Promise<boolean> { return false; }
export async function connectHealth(): Promise<boolean> { return false; }
export async function todayHealth(): Promise<{ activeKcal: number; steps: number; stepDays: string[]; canSteps: boolean } | null> { return null; }
