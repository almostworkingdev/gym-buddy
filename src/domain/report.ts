/** "Report a problem": the email text. Only app/phone details and the last error — never training or food data. */
export interface LoggedError { at: number; message: string; stack: string[] }

export function shortError(e: unknown, lines = 6): Omit<LoggedError, 'at'> {
  const err = e instanceof Error ? e : new Error(String(e));
  const stack = (err.stack ?? '').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('at ')).slice(0, lines);
  return { message: `${err.name}: ${err.message}`.slice(0, 300), stack };
}

export function reportBody(d: { version: string; versionCode: number; os: string; model: string | null; lastError: LoggedError | null }): string {
  return [
    'What happened (and what you tapped just before)?',
    '',
    '',
    '— Details for the developer —',
    `Gym Buddy ${d.version} (${d.versionCode})`,
    `${d.os}${d.model ? ` · ${d.model}` : ''}`,
    d.lastError
      ? [`Last error: ${new Date(d.lastError.at).toISOString()}`, d.lastError.message, ...d.lastError.stack].join('\n')
      : 'No error recorded.',
  ].join('\n');
}
