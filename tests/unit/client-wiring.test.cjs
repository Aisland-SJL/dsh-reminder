/**
 * Client wiring integration test: boots the REAL client bundle apply() in
 * Node against a fake ctx / session list with a fake Notification and
 * localStorage, and drives the reminder logic end to end:
 *   run ends               -> 「任务完成」 popup with the measured duration
 *   session starts waiting -> 「等待你的许可」/「等待你的回复」 popup, once per wait
 *   click                  -> focuses the window and opens the session
 *   switches               -> stored in localStorage, honoured immediately
 *   both host shapes       -> old list rows, and the newer session-status source
 *   no host packages       -> the bundle factory is given an empty require
 */
'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const settle = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const flush = () => settle(20)

function createStore(initial) {
  let snapshot = initial
  const listeners = new Set()
  return {
    getSnapshot: () => snapshot,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn) },
    set: (next) => { snapshot = next; for (const fn of [...listeners]) fn() },
  }
}

// ---- fake browser environment ---------------------------------------------
let windowFocused = 0
const notificationInstances = []
const storage = new Map()

class FakeNotification {
  static permission = 'granted'
  static requestPermission = async () => 'granted'
  constructor(title, options) {
    this.title = title
    this.options = options
    notificationInstances.push(this)
  }
  close() {}
}

global.Notification = FakeNotification
global.document = {
  documentElement: { lang: 'zh-CN' },
  visibilityState: 'visible',
  hasFocus: () => false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  getElementById: () => null,
  createElement: () => ({ setAttribute() {}, style: {}, appendChild() {} }),
  head: { appendChild() {} },
}
global.window = {
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  focus: () => { windowFocused += 1 },
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => { storage.set(key, String(value)) },
  },
}

function loadBundle() {
  const code = fs.readFileSync(path.join(__dirname, '..', '..', 'lib', 'client.js'), 'utf8')
  let handoff
  global.window.__ModuleLoader__ = { load: (h) => { handoff = h } }
  try {
    vm.runInThisContext(code, { filename: 'lib/client.js' })
  } finally {
    delete global.window.__ModuleLoader__
  }
  assert.ok(handoff, 'bundle handshake registered')
  // No host package is provided on purpose: the bundle must not need one.
  return handoff.factory((spec) => {
    if (spec.startsWith('@deepseek-ai/')) throw new Error('unexpected host package require: ' + spec)
    return {}
  })
}

function buildHarness(options = {}) {
  storage.clear()
  notificationInstances.length = 0
  windowFocused = 0
  const list = createStore({
    byId: { s1: { id: 's1', displayTitle: 'Alpha', running: false } },
    ...(options.newHost ? { phase: 'ready' } : { ids: ['s1'], current: 's1' }),
  })
  const status = createStore(new Map())
  const opened = []
  const registered = []
  const sessions = { list, open: (id) => { opened.push('sessions:' + id) } }
  const services = { sessions }
  if (options.newHost) services.uiWorkspace = { openSession: (id) => { opened.push('ui:' + id) } }
  const ctx = {
    get: (name) => services[name],
    effect: (fn) => { fn() },
    locale: { register: () => undefined },
    slots: { inject: (_name, fn) => { fn() }, register: (spec, component) => { registered.push({ spec, component }) } },
  }
  if (options.newHost) {
    ctx.inject = (names, callback) => {
      assert.deepEqual(names, ['uiSession', 'uiSession.sessionStatus'])
      callback({ uiSession: { sessionStatus: status }, effect: (fn) => { fn() } })
    }
  }
  const setRow = (id, patch) => {
    const snap = list.getSnapshot()
    list.set({ ...snap, byId: { ...snap.byId, [id]: { id, displayTitle: id, running: false, ...snap.byId[id], ...patch } } })
  }
  const setStatus = (id, value) => {
    const next = new Map(status.getSnapshot())
    next.set(id, value)
    status.set(next)
  }
  return { ctx, list, setRow, setStatus, opened, registered }
}

test('wiring: a finished run pops 「任务完成」 once, with duration, and click opens the session', async () => {
  const harness = buildHarness()
  loadBundle().apply(harness.ctx)
  await flush()
  harness.setRow('s1', { running: true })
  await settle(1100)
  harness.setRow('s1', { running: false })
  await flush()
  assert.equal(notificationInstances.length, 1)
  const popup = notificationInstances[0]
  assert.equal(popup.title, '任务完成')
  assert.match(popup.options.body, /^Alpha · \d+s$/)
  assert.equal(popup.options.silent, true)
  assert.ok(popup.options.tag.length <= 16, 'system tag stays within the oldest Windows toast limit: ' + popup.options.tag)
  assert.equal(popup.options.actions, undefined, 'no actions: Chrome page notifications reject them')
  harness.setRow('s1', { running: false })
  await flush()
  assert.equal(notificationInstances.length, 1, 'no second popup for the same run')
  popup.onclick()
  assert.equal(windowFocused, 1, 'click focuses the DSH window')
  assert.deepEqual(harness.opened, ['sessions:s1'], 'click opens the session')
})

test('wiring: nothing that was already running or waiting at load pops', async () => {
  const harness = buildHarness()
  harness.setRow('s1', { running: true, pendingInteraction: 'approval' })
  loadBundle().apply(harness.ctx)
  await flush()
  assert.equal(notificationInstances.length, 0)
})

test('wiring: old hosts — a waiting session pops once per wait', async () => {
  const harness = buildHarness()
  loadBundle().apply(harness.ctx)
  await flush()
  harness.setRow('s1', { running: true })
  harness.setRow('s1', { running: false, pendingInteraction: 'approval' })
  await flush()
  assert.equal(notificationInstances.length, 1, 'waiting is not reported as a completion')
  assert.equal(notificationInstances[0].title, '等待你的许可')
  assert.equal(notificationInstances[0].options.body, 'Alpha')
  harness.setRow('s1', { pendingInteraction: 'approval' })
  await flush()
  assert.equal(notificationInstances.length, 1, 'same wait pops once')
  harness.setRow('s1', { running: true, pendingInteraction: undefined })
  harness.setRow('s1', { running: false, pendingInteraction: 'question' })
  await flush()
  assert.equal(notificationInstances.length, 2)
  assert.equal(notificationInstances[1].title, '等待你的回复')
})

test('wiring: new hosts — status source drives popups, sub-agent sessions are ignored', async () => {
  const harness = buildHarness({ newHost: true })
  harness.setRow('kid', { parentId: 's1', displayTitle: 'Kid' })
  harness.setRow('side', { origin: 'side', displayTitle: 'Side' })
  loadBundle().apply(harness.ctx)
  await flush()
  harness.setStatus('s1', { running: true, pendingInteraction: null })
  harness.setStatus('kid', { running: true, pendingInteraction: null })
  harness.setStatus('side', { running: true, pendingInteraction: null })
  harness.setStatus('kid', { running: false, pendingInteraction: null })
  harness.setStatus('side', { running: false, pendingInteraction: null })
  await flush()
  assert.equal(notificationInstances.length, 0, 'sub-agent and side sessions never pop')
  harness.setStatus('s1', { running: false, pendingInteraction: { kind: 'approval', key: 'k1' } })
  await flush()
  assert.equal(notificationInstances.length, 1)
  assert.equal(notificationInstances[0].title, '等待你的许可')
  harness.setStatus('s1', { running: true, pendingInteraction: null })
  harness.setStatus('s1', { running: false, pendingInteraction: null, completionUnread: true })
  await flush()
  assert.equal(notificationInstances.length, 2)
  assert.equal(notificationInstances[1].title, '任务完成')
  notificationInstances[1].onclick()
  assert.deepEqual(harness.opened, ['ui:s1'], 'click uses the host UI navigation when present')
  harness.setStatus('s1', { running: true, pendingInteraction: null })
  harness.setStatus('s1', { running: false, pendingInteraction: null, completionFailed: true })
  await flush()
  assert.equal(notificationInstances.length, 2, 'a failed run does not pop a completion')
})

test('wiring: switches are saved in localStorage and honoured at once', async () => {
  const harness = buildHarness()
  loadBundle().apply(harness.ctx)
  await flush()
  assert.equal(harness.registered.length, 1, 'settings page registered')
  const { spec } = harness.registered[0]
  assert.equal(spec.name, 'settings.section')
  const injected = spec.inject()
  assert.equal(injected.hooks.settings.getSnapshot().value.completionEnabled, true)
  await injected.update('completionEnabled', false)
  await injected.update('approvalEnabled', false)
  assert.equal(JSON.parse(storage.get('dsh.reminder.settings.v1')).completionEnabled, false)
  harness.setRow('s1', { running: true })
  harness.setRow('s1', { running: false })
  harness.setRow('s1', { pendingInteraction: 'approval' })
  await flush()
  assert.equal(notificationInstances.length, 0, 'both switches off: nothing pops')
})

test('wiring: saved switches are read back on the next load', async () => {
  const harness = buildHarness()
  storage.set('dsh.reminder.settings.v1', JSON.stringify({ completionEnabled: false }))
  loadBundle().apply(harness.ctx)
  await flush()
  harness.setRow('s1', { running: true })
  harness.setRow('s1', { running: false })
  await flush()
  assert.equal(notificationInstances.length, 0)
})

test('wiring: popup titles follow the page language', async () => {
  const harness = buildHarness()
  global.document.documentElement.lang = 'en'
  try {
    loadBundle().apply(harness.ctx)
    await flush()
    harness.setRow('s1', { running: true })
    harness.setRow('s1', { running: false })
    harness.setRow('s1', { pendingInteraction: 'question' })
    await flush()
    assert.deepEqual(notificationInstances.map((n) => n.title), ['Task complete', 'Waiting for your answer'])
    assert.equal(harness.registered[0].spec.label(), 'Reminders')
  } finally {
    global.document.documentElement.lang = 'zh-CN'
  }
})
