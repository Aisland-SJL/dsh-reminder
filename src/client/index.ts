/**
 * dsh-reminder client plugin: cross-window desktop reminders. It watches the
 * host's session list and pops a bottom-right notification when a run ends
 * or a session starts waiting for the user; clicking the popup focuses DSH
 * and opens that session.
 *
 * Since 0.2.0 the plugin reads only the session list (plus the optional
 * session-status source of newer hosts) and keeps its preferences in
 * localStorage. It imports no host package at runtime, so a host release
 * that reshapes its settings or remote interfaces cannot stop it loading.
 */
import { NS, zh, en, uiIsChinese } from './locales.ts'
import { adoptStyles } from './styles.ts'
import { ReminderSection, type ReminderSectionInjected } from './SettingsSection.tsx'
import { diffSessions, formatDuration, toPendingView, type SessionRow, type TrackedSession } from './controller.ts'
import { ICON_APPROVAL, ICON_COMPLETION, popupDurationMs, popupNotify, requestNotifyPermission, unlockAudio } from './notify.ts'
import { createSettingsStore } from './settings-store.ts'
import { debugLog, record } from './debug.ts'

/** Required services: the session list, the slot registry, and the locale registry. */
export const inject = ['sessions', 'slots', 'locale']

/** DSH 0.1 stores the open session on the list; 0.2+ marks it by main-view retention. */
function currentSessionOf(snapshot: any): string {
  if (typeof snapshot?.current === 'string') return snapshot.current
  const rows = Object.values(snapshot?.byId ?? {}) as any[]
  const row = rows.find((candidate) => (candidate?.retainedBy?.mainView ?? 0) > 0)
  return typeof row?.id === 'string' ? row.id : ''
}

/** Open a session through whichever navigation face this host has. */
function openHostSession(ctx: any, sessions: any, id: string): void {
  try {
    const ui = typeof ctx?.get === 'function' ? ctx.get('uiWorkspace') : undefined
    if (typeof ui?.openSession === 'function') { ui.openSession(id); return }
    if (typeof sessions?.open === 'function') sessions.open(id)
  } catch (error) {
    console.error('[dsh-reminder] open session failed:', error)
  }
}

/**
 * Compose the reminder surface.
 * @param ctx - client root context.
 */
export function apply(ctx: any): void {
  adoptStyles()
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-reminder: dictionaries')
  requestNotifyPermission()

  const notifyState = (): string => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
  // `rows()` shows what the plugin currently reads from the host's session list.
  ;(window as unknown as { __dshReminderDebug?: object }).__dshReminderDebug = {
    get events() { return debugLog.getSnapshot().map((event) => event.at + ' ' + event.text) },
    rows: () => { try { return [...listRows().values()] } catch (error) { return String(error) } },
  }
  record('loaded (v0.2); permission=' + notifyState())

  const sessions: any = typeof ctx.get === 'function' ? ctx.get('sessions') : ctx.sessions
  const settings = createSettingsStore()

  // Chrome autoplay policy: the audio context must be created/resumed inside
  // a user gesture. The first click or key press unlocks it and, while the
  // permission is still undecided, asks for it once.
  {
    const gesture = (): void => {
      unlockAudio()
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') requestNotifyPermission()
      window.removeEventListener('pointerdown', gesture)
      window.removeEventListener('keydown', gesture)
    }
    window.addEventListener('pointerdown', gesture)
    window.addEventListener('keydown', gesture)
  }

  // ---- session list projection ---------------------------------------------
  /** Newer hosts publish running / pending / failed per session here; absent on older hosts. */
  let statusSource: any

  const listRows = (): Map<string, SessionRow> => {
    const rows = new Map<string, SessionRow>()
    const snapshot = sessions?.list?.getSnapshot?.()
    const statuses = statusSource?.getSnapshot?.()
    for (const [id, row] of Object.entries(snapshot?.byId ?? {}) as Array<[string, any]>) {
      if (row === undefined || row === null) continue
      // Sub-agent and side sessions are not shown in the sidebar; their runs are not the user's tasks.
      if (row.origin === 'subagent' || row.origin === 'side' || typeof row.parentId === 'string') continue
      const status = typeof statuses?.get === 'function' ? statuses.get(id) : undefined
      const title = [row.displayTitle, row.title, row.name].find((value) => typeof value === 'string' && value !== '')
      rows.set(id, {
        sessionId: id,
        displayTitle: title ?? 'DSH',
        running: (status?.running ?? row.running) === true,
        pending: toPendingView(status !== undefined ? status.pendingInteraction : row.pendingInteraction),
        failed: status?.completionFailed === true,
      })
    }
    return rows
  }

  // ---- popups ----------------------------------------------------------------
  const open = (id: string): void => { openHostSession(ctx, sessions, id) }

  let tracked: Map<string, TrackedSession> | undefined
  const reconcile = (): void => {
    let rows: Map<string, SessionRow>
    try {
      rows = listRows()
    } catch (error) {
      console.error('[dsh-reminder] session list read failed:', error)
      return
    }
    const now = Date.now()
    const diff = diffSessions(tracked, rows, now)
    for (const [id, row] of rows) {
      const before = tracked?.get(id)
      if (before !== undefined && !before.running && row.running) record('run started: ' + row.displayTitle)
    }
    tracked = diff.state
    const current = settings.getSnapshot().value
    for (const hit of diff.completions) {
      if (!current.completionEnabled) { record('completion skipped (switched off): ' + hit.sessionId); continue }
      const body = hit.durationMs === undefined ? hit.displayTitle : hit.displayTitle + ' · ' + formatDuration(hit.durationMs)
      const tag = 'done ' + hit.displayTitle + ' @' + String(now)
      const shown = popupNotify(uiIsChinese() ? '任务完成' : 'Task complete', {
        tag, body, sessionId: hit.sessionId,
        durationMs: popupDurationMs(current.completionDuration),
        icon: ICON_COMPLETION,
        onOpen: open,
      })
      record('run ended, popup ' + (shown ? 'sent to system: ' : 'BLOCKED (permission=' + notifyState() + '): ') + tag)
    }
    for (const hit of diff.interactions) {
      if (!current.approvalEnabled) { record('interaction skipped (switched off): ' + hit.sessionId); continue }
      const tag = 'wait ' + hit.displayTitle + ' @' + String(now)
      // Hosts name the kind differently ('approval', 'tool-approval', ...); match loosely.
      const isApproval = /approv|permission/i.test(hit.kind)
      const zhTitle = isApproval ? '等待你的许可' : '等待你的回复'
      const enTitle = isApproval ? 'Waiting for your approval' : 'Waiting for your answer'
      const shown = popupNotify(uiIsChinese() ? zhTitle : enTitle, {
        tag, body: hit.displayTitle, sessionId: hit.sessionId,
        durationMs: popupDurationMs(current.completionDuration),
        icon: ICON_APPROVAL,
        onOpen: open,
      })
      record('waiting for you (kind=' + (hit.kind || '?') + '), popup ' + (shown ? 'sent to system: ' : 'BLOCKED (permission=' + notifyState() + '): ') + tag)
    }
  }

  const list = sessions?.list
  if (typeof list?.subscribe === 'function' && typeof list?.getSnapshot === 'function') {
    ctx.effect(() => list.subscribe(reconcile), 'dsh-reminder: session list')
    reconcile()
  } else {
    record('session list unavailable on this host: reminders are off')
  }

  // Optional: hosts without uiSession simply never run this callback.
  if (typeof ctx.inject === 'function') {
    try {
      // The status table is its own sub-service: the host rejects reading
      // `uiSession.sessionStatus` unless both names are injected.
      ctx.inject(['uiSession', 'uiSession.sessionStatus'], (statusCtx: any) => {
        let source: any
        try {
          source = statusCtx.uiSession?.sessionStatus
        } catch (error) {
          record('session status source refused: ' + String(error))
          return
        }
        if (typeof source?.getSnapshot !== 'function' || typeof source?.subscribe !== 'function') {
          record('session status source has an unknown shape: waiting prompts are not seen')
          return
        }
        statusSource = source
        record('session status source attached: waiting prompts are seen')
        reconcile()
        const dispose = source.subscribe(reconcile)
        statusCtx.effect(() => () => {
          dispose()
          if (statusSource === source) statusSource = undefined
        }, 'dsh-reminder: session status')
      })
    } catch (error) {
      console.error('[dsh-reminder] session status source unavailable:', error)
    }
  }

  // ---- settings page ----------------------------------------------------------
  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'reminder',
    order: 60,
    label: () => (uiIsChinese() ? zh.nav : en.nav),
    locale: NS,
    inject: (): ReminderSectionInjected => ({
      hooks: { settings },
      update: async (field, value) => { settings.update(field, value) },
    }),
  }, ReminderSection))
}
