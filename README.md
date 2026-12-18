# dsh-reminder 🔔

<p align="center"><b>English</b> · <a href="README.zh.md">简体中文</a></p>

**A cross-window reminder plugin for DeepSeek Harness** — while you work in any other window, it taps you on the shoulder the moment a task **finishes** or a conversation **waits for your approval or answer**. Codex / WorkBuddy style.

<img src="assets/toast-preview.svg" alt="Toast preview" width="720">

---

## ✨ Features

| 🎯 | Feature | Description |
|---|---------|-------------|
| 🟢 | Completion | Pops "Task complete" when a run ends, with session · duration and a green check icon |
| 🟡 | Waiting | Pops "Waiting for your approval" / "Waiting for your answer" with the session name and an amber alert icon |
| 🎯 | Pops in any window | Notifies even while you work in other apps |
| 🖱️ | Click to return | Clicking focuses the DSH window and opens the session |
| ⏱️ | Auto-dismiss | Gone in 3-5 s (adjustable) |
| 🎵 | Soft chime | A gentle two-note chime (D4→A4) — nothing startling |
| 🔁 | Deduplicated | One popup per run and per wait; nothing already in progress when the page opens pops |
| 🛡️ | Reminds, never acts | Never approves on your behalf |

---

## 🤔 Why

- 😴 *Nobody calls you for approvals* — the agent waits while you are away; now an amber popup tells you
- 👀 *Nobody tells you it's done* — no completion signal before; now a green popup tells you

---

## 🚀 Quick start

1. **Install** (restart DSH afterwards):

   Web:

   ```
   dsh plugin --profile web add "https://github.com/Aisland-SJL/dsh-reminder/releases/latest/download/dsh-reminder.tgz"
   ```

   Desktop:

   ```
   dsh plugin --profile desktop add "https://github.com/Aisland-SJL/dsh-reminder/releases/latest/download/dsh-reminder.tgz"
   ```

2. **Grant permission**: Settings → Reminders → "Enable & test notifications" → Allow — a test popup arrives instantly
3. **Enjoy**: Switch away and work — the popups come to you

> ⚠️ **Not on npm**: the `dsh-reminder` package on npm is a different project by another developer. Do not install this plugin with `npm i dsh-reminder`.

### Compatibility

| DSH version | Status |
|---|---|
| 0.3.0-rc.4 (Windows desktop app) | 0.2.0 tested with real tasks: the test notification, "Task complete" and "Waiting for your approval" all pop |
| 0.2.2-rc.5, 0.3.0-rc.2, 0.3.0-rc.4 (web) | 0.2.0 checked in isolated web instances: installs, loads, settings page works, session list is read |
| Other 0.2.x / 0.3.x | Not tested one by one; 0.2.0 no longer calls DSH's settings or remote interfaces; it reads the session list and, where the host has one, the session status table |
| 0.1.x | Use the [v0.1.0](https://github.com/Aisland-SJL/dsh-reminder/tree/v0.1.0) source; 0.1.0 does not load on 0.2 or later |

Not tested before release: clicking a popup to jump back to its conversation, the "Waiting for your answer" popup (when the AI asks you a question), and real tasks on the web profile or on DSH 0.2.x. If a popup does not appear, open Settings → Reminders, copy the "Recent activity" lines and open an issue.

---

## ⚙️ Settings

| Setting | Default | Description |
|---|---|---|
| Notification permission | unset | One-click grant + test popup |
| Waiting reminders | On | Off = no popup when a conversation waits for your approval or answer |
| Completion reminders | On | Off = no completion popups |
| Duration | 4 s | Seconds before auto-dismiss, adjustable 3-5 s |
| Failure alerts | Off (reserved) | Not available yet |

Settings are saved in the current browser (localStorage); another browser or computer starts from the defaults.

---

## 🏗️ Architecture

Since 0.2.0 the plugin does one thing: **watch the session list in the browser**.

- **client**: subscribes to the session list (and, on newer DSH, its session-status source); a run going from running to stopped is a completion, a new pending interaction is a wait. Pops via the Notification API with a Web Audio chime
- **host**: an empty shell, present only so DSH loads the package
- **No DSH internals**: no `@deepseek-ai/*` package is required at runtime and settings stay in the browser. 0.1.0 stopped loading precisely because DSH changed its settings and remote interfaces
- **Read-only**: never mutates DSH core behavior

---

## 🔧 Development

```bash
npm install
npm run check        # typecheck + build + all tests (21)
npm run pack         # the same, then writes the installable package to dist/
```

- Artifacts: `lib/index.js` (host), `lib/client.js` (single-file client, ModuleLoader handshake), `lib/types/` (.d.ts)
- Troubleshooting: in the browser console, `__dshReminderDebug.events` lists recent events and `__dshReminderDebug.rows()` shows the sessions the plugin reads

---

## ⚠️ Known limits

- Chrome page notifications reject `actions` (ServiceWorker persistent notifications only) — dismiss via auto-close or the hover ✕
- Permission must be requested from a user gesture (browser policy) — the settings button does it in one click
- The chime unlocks on the first click (autoplay policy)
- Works only while a DSH page is open; tasks that end while it is closed are not reported later
- Duration is measured from when the plugin saw the run start; a task already running when the page opens shows no duration

---

## 📄 License

[MIT](LICENSE)
