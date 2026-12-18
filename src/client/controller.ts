/**
 * dsh-reminder client detection logic: pure diff helpers over the DSH
 * client session list. No DOM, no React,
 * no package imports — unit-tested through the standalone test build.
 */
/** One pending user interaction of a session (approval, question, plan review…). */
export interface PendingInteractionView {
  /** Interaction kind as the host reports it ('approval', 'question', …). */
  kind: string
  /** Host identity of this interaction; '' on hosts that expose none. */
  key: string
}

/** The session-list projection this controller consumes. */
export interface SessionRow {
  sessionId: string
  displayTitle: string
  running: boolean
  pending?: PendingInteractionView
  /** The last run ended in an error (no completion popup for it). */
  failed?: boolean
}

/** What the tracker remembers about one session between observations. */
export interface TrackedSession {
  running: boolean
  /** When this client saw the run start; undefined if it was already running at first sight. */
  startedAt?: number
  /** Identity of the pending interaction last seen ('' = none). */
  pendingId: string
}

/** One observation's outcome: the next tracker state plus the popups to show. */
export interface SessionDiff {
  state: Map<string, TrackedSession>
  completions: Array<{ sessionId: string; displayTitle: string; durationMs?: number }>
  interactions: Array<{ sessionId: string; displayTitle: string; kind: string; pendingId: string }>
}

/** Identity of a pending interaction; '' when nothing is pending. */
export function pendingIdOf(pending: PendingInteractionView | undefined): string {
  return pending === undefined ? '' : pending.kind + ':' + pending.key
}

/**
 * Normalize the host's pendingInteraction value: old hosts report a bare
 * kind string, newer hosts an object with kind and key.
 */
export function toPendingView(raw: unknown): PendingInteractionView | undefined {
  if (raw === undefined || raw === null || raw === false) return undefined
  if (typeof raw === 'string') return raw === '' ? undefined : { kind: raw, key: '' }
  if (typeof raw !== 'object') return undefined
  const value = raw as { kind?: unknown; key?: unknown }
  return {
    kind: typeof value.kind === 'string' ? value.kind : '',
    key: typeof value.key === 'string' ? value.key : '',
  }
}

/**
 * Edge detection over the whole session list.
 *
 * - Completion: a session this client saw running has stopped, nothing is
 *   waiting on the user, and the run did not fail.
 * - Interaction: a session already being tracked shows a pending interaction
 *   whose identity differs from the one last seen.
 *
 * The first observation, and the first sight of any session, only record a
 * baseline: whatever was already running or waiting when the page loaded
 * never pops.
 */
export function diffSessions(
  prev: ReadonlyMap<string, TrackedSession> | undefined,
  next: ReadonlyMap<string, SessionRow>,
  now: number,
): SessionDiff {
  const state = new Map<string, TrackedSession>()
  const completions: SessionDiff['completions'] = []
  const interactions: SessionDiff['interactions'] = []
  for (const [id, row] of next) {
    const before = prev?.get(id)
    const pendingId = pendingIdOf(row.pending)
    let startedAt: number | undefined
    if (row.running) startedAt = before === undefined ? undefined : (before.running ? before.startedAt : now)
    state.set(id, { running: row.running, startedAt, pendingId })
    if (before === undefined) continue
    if (before.running && !row.running && pendingId === '' && row.failed !== true) {
      completions.push({
        sessionId: id,
        displayTitle: row.displayTitle,
        durationMs: before.startedAt === undefined ? undefined : Math.max(0, now - before.startedAt),
      })
    }
    if (pendingId !== '' && pendingId !== before.pendingId) {
      interactions.push({ sessionId: id, displayTitle: row.displayTitle, kind: row.pending?.kind ?? '', pendingId })
    }
  }
  return { state, completions, interactions }
}

/** Format a millisecond duration as "Xm Ys" / "Ys" / "<1s". */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '<1s'
  if (ms < 1000) return '<1s'
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes === 0) return seconds + 's'
  return minutes + 'm ' + seconds + 's'
}
