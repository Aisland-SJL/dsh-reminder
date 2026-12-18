/**
 * The plugin's event log: the last events, kept in memory, shown on the
 * settings page and exposed as window.__dshReminderDebug.events. It is how a
 * user (or a bug report) can tell whether a reminder was detected, handed to
 * the system, shown, or refused.
 */

/** One logged event. */
export interface DebugEvent {
  at: number
  text: string
}

const MAX_EVENTS = 200
let events: DebugEvent[] = []
const listeners = new Set<() => void>()

/** Append one event and tell the settings page. */
export function record(text: string): void {
  try { console.info('[dsh-reminder]', text) } catch { /* no console */ }
  events = [...events, { at: Date.now(), text }].slice(-MAX_EVENTS)
  for (const listener of [...listeners]) {
    try { listener() } catch { /* a broken listener must not stop logging */ }
  }
}

/** Snapshot store face over the log (stable array identity between events). */
export const debugLog = {
  getSnapshot: (): readonly DebugEvent[] => events,
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
}
