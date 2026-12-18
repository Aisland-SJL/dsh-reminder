/**
 * The reminder preferences store. Since 0.2.0 the preferences are kept in
 * this browser's localStorage instead of the host's settings provider: the
 * notification permission is per browser anyway, and the plugin then needs
 * no host-side interface to read or write them.
 */
import {
  defaultReminderSettings,
  normalizeReminderSettings,
  type ReminderSettings,
  type ReminderSettingsField,
} from '../contract.ts'

/** localStorage key of the preferences (one JSON object). */
export const SETTINGS_KEY = 'dsh.reminder.settings.v1'

/** Minimal structural face of the settings snapshot store. */
export interface SettingsStoreFace {
  getSnapshot(): { value: ReminderSettings }
  subscribe(listener: () => void): () => void
}

/** The store plus its one-field write verb. */
export interface SettingsStore extends SettingsStoreFace {
  update(field: ReminderSettingsField, value: unknown): void
}

function read(): ReminderSettings {
  try {
    const raw = window.localStorage?.getItem(SETTINGS_KEY)
    if (typeof raw === 'string' && raw !== '') return normalizeReminderSettings(JSON.parse(raw))
  } catch {
    // Unreadable or blocked storage: fall back to the defaults.
  }
  return defaultReminderSettings()
}

/** Create the store; it follows changes made in other tabs of the same browser. */
export function createSettingsStore(): SettingsStore {
  let snapshot = { value: read() }
  const listeners = new Set<() => void>()
  const publish = (value: ReminderSettings): void => {
    snapshot = { value }
    for (const listener of [...listeners]) listener()
  }
  try {
    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key === SETTINGS_KEY) publish(read())
    })
  } catch {
    // No storage events in this environment.
  }
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    update: (field, value) => {
      const next = normalizeReminderSettings({ ...snapshot.value, [field]: value })
      try {
        window.localStorage?.setItem(SETTINGS_KEY, JSON.stringify(next))
      } catch {
        // Storage unavailable: the choice still applies until the page reloads.
      }
      publish(next)
    },
  }
}
