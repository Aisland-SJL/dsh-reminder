# dsh-reminder 🔔

<p align="center"><b>English</b> · <a href="README.zh.md">简体中文</a></p>

**A cross-window reminder plugin for DeepSeek Harness** — while you work in any other window, it taps you on the shoulder the moment a task **finishes** or **waits for your approval**. Codex / WorkBuddy style.

<img src="assets/toast-preview.svg" alt="Toast preview" width="720">

---

## ✨ Features

| 🎯 | Feature | Description |
|---|---------|-------------|
| 🟢 | Completion | Pops "Task completed" on every turn end, with session · duration and a green check icon |
| 🟡 | Approval | Pops "Waiting for your approval" with the tool name and an amber alert icon |
| 🎯 | Pops in any window | Notifies even while you work in other apps |
| 🖱️ | Click to return | Clicking focuses the DSH window and opens the session |
| ⏱️ | Auto-dismiss | Gone in 3-5 s (adjustable) |
| 🎵 | Soft chime | A gentle two-note chime (D4→A4) — nothing startling |
| 🔁 | Deduplicated | Never pops twice for the same event |
| 🛡️ | Reminds, never acts | Never approves on your behalf |

---

## 🤔 Why

- 😴 *Nobody calls you for approvals* — the agent waits while you are away; now an amber popup tells you
- 👀 *Nobody tells you it's done* — no completion signal before; now a green popup tells you

---

## 🚀 Quick start

> ⚠️ **Compatibility**: v0.1.0 was built in August 2026 for the DSH version of that time. It does **not** load on DSH 0.2.x or 0.3 (checked on 0.2.2-rc.5 and 0.3.0-rc.2).
>
> ⚠️ **Not on npm**: the `dsh-reminder` package on npm is a different project by another developer. Do not install this plugin with `npm i dsh-reminder`.

1. **Install**: build from source (see Development below), then `dsh plugin --profile web add "<path to this folder>"`, register `dsh-reminder` in the profile bundle list, restart the DSH web process
2. **Grant permission**: Settings → Reminders → "Enable & test notifications" → Allow — a test popup arrives instantly
3. **Enjoy**: Switch away and work — the popups come to you

---

## ⚙️ Settings

| Setting | Default | Description |
|---|---|---|
| Notification permission | unset | One-click grant + test popup |
| Approval reminders | On | Off = no approval popups |
| Completion reminders | On | Off = no completion popups |
| Duration | 3-5 s | Seconds before auto-dismiss |
| Failure alerts | Off (reserved) | Planned for v0.3 |

---

## 🏗️ Architecture

One package ships the **host Cordis plugin** and the **web client**:

- **host**: registers the settings namespace plus a plugin-owned Typert Remote (`reminder/getSettings` · `updateSettings`) — plugin namespaces sit outside the web settings allowlist
- **client**: subscribes to the session list and conversation snapshots (turn/end, approval/requested arrive over the mux stream), pops via the Notification API with a Web Audio chime
- **Read-only**: never mutates DSH core behavior

---

## 🔧 Development

```bash
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm test            # node tests/unit/*.test.cjs (16 tests)
pnpm run build       # esbuild: host ESM + single-file client CJS (ModuleLoader handshake) + tsc d.ts
```

- Artifacts: `lib/index.js` (host ESM), `lib/client.js` (client), `lib/types/` (.d.ts)
- Offline dev: no new dependencies; @deepseek-ai/* types and local esbuild/typescript come from `03_local/codes` (not in git)

---

## ⚠️ Known limits

- Chrome page notifications reject `actions` (ServiceWorker persistent notifications only) — dismiss via auto-close or the hover ✕
- Permission must be requested from a user gesture (browser policy) — the settings button does it in one click
- The chime unlocks on the first click (autoplay policy)

---

## 📄 License

[MIT](LICENSE)
