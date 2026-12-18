/**
 * dsh-reminder host plugin. Since 0.2.0 the host half does nothing: the
 * reminder preferences live in the browser (localStorage) and the client
 * half observes the session list directly, so the plugin no longer touches
 * the host's settings provider or Typert registry — the two interfaces that
 * changed under it between DSH releases. The entry only has to exist so the
 * loader can mount the package and serve /plugins/dsh-reminder/client.js.
 */

/** Cordis plugin name (the Loader entry and client bundle id). */
export const name = 'dsh-reminder'

/** No host services are required. */
export const inject: string[] = []

/** Nothing to mount on the host. */
export function apply(): void {}
