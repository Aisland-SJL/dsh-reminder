/**
 * Unit tests for the dsh-reminder client detection logic (pure).
 * Run with: node tests/unit/controller.test.cjs
 * The controller is built to lib-testing/controller.cjs by build.mjs.
 */
'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { diffSessions, formatDuration, pendingIdOf, toPendingView } = require('../../lib-testing/controller.cjs')
const { defaultReminderSettings, normalizeReminderSettings } = require('../../lib-testing/contract.cjs')

const row = (overrides) => ({
  sessionId: 's1',
  displayTitle: 'Session 1',
  running: false,
  ...overrides,
})
const rows = (...list) => new Map(list.map((r) => [r.sessionId, r]))

// ---- diffSessions: completions ---------------------------------------------------

test('diffSessions: the first observation only baselines', () => {
  const diff = diffSessions(undefined, rows(row({ running: true }), row({ sessionId: 's2', pending: { kind: 'approval', key: 'a' } })), 1000)
  assert.deepEqual(diff.completions, [])
  assert.deepEqual(diff.interactions, [])
  assert.equal(diff.state.get('s1').running, true)
  assert.equal(diff.state.get('s1').startedAt, undefined, 'already running at first sight: start unknown')
})

test('diffSessions: running to idle fires one completion with the measured duration', () => {
  let diff = diffSessions(undefined, rows(row()), 1000)
  diff = diffSessions(diff.state, rows(row({ running: true })), 2000)
  assert.deepEqual(diff.completions, [])
  diff = diffSessions(diff.state, rows(row()), 6500)
  assert.deepEqual(diff.completions, [{ sessionId: 's1', displayTitle: 'Session 1', durationMs: 4500 }])
  diff = diffSessions(diff.state, rows(row()), 7000)
  assert.deepEqual(diff.completions, [], 'idle to idle never fires')
})

test('diffSessions: a run already in progress at first sight completes without a duration', () => {
  let diff = diffSessions(undefined, rows(row({ running: true })), 1000)
  diff = diffSessions(diff.state, rows(row()), 9000)
  assert.deepEqual(diff.completions, [{ sessionId: 's1', displayTitle: 'Session 1', durationMs: undefined }])
})

test('diffSessions: stopping to wait for the user is not a completion', () => {
  let diff = diffSessions(undefined, rows(row()), 0)
  diff = diffSessions(diff.state, rows(row({ running: true })), 10)
  diff = diffSessions(diff.state, rows(row({ pending: { kind: 'approval', key: 'a1' } })), 20)
  assert.deepEqual(diff.completions, [])
  assert.equal(diff.interactions.length, 1)
})

test('diffSessions: a failed run does not pop a completion', () => {
  let diff = diffSessions(undefined, rows(row({ running: true })), 0)
  diff = diffSessions(diff.state, rows(row({ failed: true })), 10)
  assert.deepEqual(diff.completions, [])
})

test('diffSessions: a session seen for the first time later only baselines', () => {
  let diff = diffSessions(undefined, rows(row()), 0)
  diff = diffSessions(diff.state, rows(row(), row({ sessionId: 's2', pending: { kind: 'question', key: 'q' } })), 10)
  assert.deepEqual(diff.interactions, [])
  assert.deepEqual(diff.completions, [])
})

// ---- diffSessions: interactions ----------------------------------------------------

test('diffSessions: each new pending identity fires once', () => {
  let diff = diffSessions(undefined, rows(row()), 0)
  diff = diffSessions(diff.state, rows(row({ pending: { kind: 'approval', key: 'a1' } })), 10)
  assert.deepEqual(diff.interactions, [{ sessionId: 's1', displayTitle: 'Session 1', kind: 'approval', pendingId: 'approval:a1' }])
  diff = diffSessions(diff.state, rows(row({ pending: { kind: 'approval', key: 'a1' } })), 20)
  assert.deepEqual(diff.interactions, [], 'same identity does not fire again')
  diff = diffSessions(diff.state, rows(row({ pending: { kind: 'approval', key: 'a2' } })), 30)
  assert.equal(diff.interactions.length, 1, 'a replacement interaction fires')
})

test('diffSessions: hosts without interaction keys fire again after the wait clears', () => {
  const waiting = row({ pending: { kind: 'approval', key: '' } })
  let diff = diffSessions(undefined, rows(row()), 0)
  diff = diffSessions(diff.state, rows(waiting), 10)
  assert.equal(diff.interactions.length, 1)
  diff = diffSessions(diff.state, rows(row({ running: true })), 20)
  diff = diffSessions(diff.state, rows(waiting), 30)
  assert.equal(diff.interactions.length, 1, 'second keyless approval is not swallowed')
})

test('toPendingView / pendingIdOf: old string form and new object form', () => {
  assert.equal(toPendingView(undefined), undefined)
  assert.equal(toPendingView(null), undefined)
  assert.equal(toPendingView(''), undefined)
  assert.deepEqual(toPendingView('approval'), { kind: 'approval', key: '' })
  assert.deepEqual(toPendingView({ kind: 'question', key: 'k1' }), { kind: 'question', key: 'k1' })
  assert.deepEqual(toPendingView({}), { kind: '', key: '' })
  assert.equal(pendingIdOf(undefined), '')
  assert.equal(pendingIdOf({ kind: 'approval', key: 'k' }), 'approval:k')
})

// ---- formatters ----------------------------------------------------------------

test('formatDuration', () => {
  assert.equal(formatDuration(-1), '<1s')
  assert.equal(formatDuration(500), '<1s')
  assert.equal(formatDuration(45000), '45s')
  assert.equal(formatDuration(200000), '3m 20s')
  assert.equal(formatDuration(60000), '1m 0s')
})

// ---- normalizeReminderSettings --------------------------------------------------

test('normalizeReminderSettings: defaults fill missing fields', () => {
  assert.deepEqual(normalizeReminderSettings(undefined), defaultReminderSettings())
  assert.deepEqual(normalizeReminderSettings(null), defaultReminderSettings())
  assert.deepEqual(normalizeReminderSettings({}), defaultReminderSettings())
})

test('normalizeReminderSettings: clamps out-of-range numbers and fixes bad types', () => {
  const value = normalizeReminderSettings({
    completionDuration: 4.7,
    maxStack: 999,
    approvalEnabled: 'yes',
  })
  assert.equal(value.completionDuration, 5)
  assert.equal(value.maxStack, 10)
  assert.equal(value.approvalEnabled, true)
  const low = normalizeReminderSettings({ completionDuration: 1, maxStack: -3 })
  assert.equal(low.completionDuration, 3)
  assert.equal(low.maxStack, 1)
})
