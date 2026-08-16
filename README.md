# dsh-reminder 🔔

**DSH 跨窗口提醒插件** · A cross-window reminder plugin for **DeepSeek Harness** — Codex / WorkBuddy style.

你在别的窗口忙时，任务**完成**或**需要许可**，它就在屏幕右下角轻轻叫你一声。
While you work in any other window, it taps you on the shoulder the moment a task **finishes** or **waits for your approval**.

<img src="assets/toast-preview.svg" alt="通知预览 / Toast preview" width="720">

---

## ✨ 功能 / Features

| 🎯 | 功能 | 说明 |
|---|------|------|
| 🟢 | 任务完成提醒<br>Completion | 每个回合结束弹出「任务完成」：会话名 · 耗时 + 绿色对勾图标<br>Pops "Task completed" on every turn end, with session · duration and a green check icon |
| 🟡 | 审批提醒<br>Approval | 出现等待许可的操作时弹出「等待你的许可」+ 工具名 + 琥珀感叹图标<br>Pops "Waiting for your approval" with the tool name and an amber alert icon |
| 🎯 | 任何窗口都弹<br>Pops in any window | 切到其他应用也照样弹，不用守着页面<br>Notifies even while you work in other apps |
| 🖱️ | 点击回 DSH<br>Click to return | 点通知直接回到 DSH 界面并打开对应会话<br>Clicking focuses the DSH window and opens the session |
| ⏱️ | 3-5 秒自动消失<br>Auto-dismiss | 不打扰，稍纵即逝（时长可调）<br>Unobtrusive, gone in 3-5 s (adjustable) |
| 🎵 | 轻柔双音<br>Soft chime | D4→A4 双音符提示音，不吓人<br>A gentle two-note chime — nothing startling |
| 🔁 | 智能去重<br>Deduplicated | 同一任务 / 同一审批只弹一次<br>Never pops twice for the same event |
| 🛡️ | 只提醒不代劳<br>Reminds, never acts | 绝不替用户审批<br>Never approves on your behalf |

---

## 🤔 为什么需要 / Why

- 😴 **审批没人叫** — Agent 卡在等许可，你却不知道；现在有琥珀色提醒
  <br>*Nobody calls you for approvals* — the agent waits while you are away; now an amber popup tells you
- 👀 **完成没人说** — 任务跑完无提示，只能来回切窗口；现在有绿色提醒
  <br>*Nobody tells you it's done* — no completion signal before; now a green popup tells you

---

## 🚀 快速开始 / Quick start

1. **安装 / Install**：`dsh plugin --profile web add <dsh-reminder>`（或 `npm i dsh-reminder`），把 `dsh-reminder` 加进 profile 的 bundle 组合，重启 DSH web 进程
   <br>*Register the plugin in the profile bundle list, then restart the DSH web process*
2. **开权限 / Grant permission**：设置 → 提醒 →「开启并测试通知」→ 浏览器弹窗选允许，立即收到一条测试通知
   <br>*Settings → Reminders → "Enable & test notifications" → Allow — a test popup arrives instantly*
3. **坐等提醒 / Enjoy**：切到别的窗口干活，任务完成或需要许可时右下角见
   <br>*Switch away and work — the popups come to you*

---

## ⚙️ 设置 / Settings

| 设置项 Setting | 默认 Default | 说明 Description |
|---|---|---|
| 桌面通知权限 Permission | 未授权 / unset | 一键授权 + 测试通知 / one-click grant + test popup |
| 审批提醒 Approval reminders | 开 / On | 关闭后不弹审批通知 / off = no approval popups |
| 完成提醒 Completion reminders | 开 / On | 关闭后不弹完成通知 / off = no completion popups |
| 通知停留时长 Duration | 3-5 秒 | 自动消失秒数 / seconds before auto-dismiss |
| 失败/取消提醒 Failure alerts | 关（预留）| v0.3 规划 / planned for v0.3 |

---

## 🏗️ 架构 / Architecture

DSH 插件 = **host Cordis 插件 + Web 客户端**同包分发 / *one package ships the host Cordis plugin and the web client*：

- **host**：注册 reminder 设置命名空间 + 自有 Typert Remote（reminder/getSettings·updateSettings）——插件命名空间不在 Web 设置 API 白名单内，故走自建通道
  <br>*registers the settings namespace plus a plugin-owned Typert Remote, because plugin namespaces sit outside the web settings allowlist*
- **client**：订阅会话列表与当前会话快照（turn/end、approval/requested 经 mux 流直达浏览器），Notification API 弹窗 + Web Audio 双音
  <br>*subscribes to the session list and conversation snapshots (turn/end, approval/requested arrive over the mux stream), pops via the Notification API with a Web Audio chime*
- **只读 / Read-only**：绝不修改 DSH 核心行为 / *never mutates DSH core behavior*

---

## 🔧 开发 / Development

```bash
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm test            # node tests/unit/*.test.cjs  (16 tests)
pnpm run build       # esbuild: host ESM + client CJS (ModuleLoader handshake) + tsc d.ts
```

- 构建产物 / *Artifacts*：`lib/index.js`（host ESM）、`lib/client.js`（客户端单文件 CJS）、`lib/types/`（.d.ts）
- 离线开发 / *Offline dev*：本机不引入新依赖；@deepseek-ai/* 类型与本机 esbuild/typescript 经 `03_local/codes` 提供（不入 git）

---

## ⚠️ 已知约束 / Known limits

- Chrome 页面通知**不支持按钮**（actions 仅 ServiceWorker 持久通知可用）——关闭方式：自动消失 / 悬停系统 ✕
  <br>*Chrome page notifications reject `actions` — dismiss via auto-close or the hover ✕*
- 通知权限必须**用户手势**申请（浏览器安全规定）——设置页按钮一键完成
  <br>*Permission must be requested from a user gesture (browser policy) — the settings button does it in one click*
- 提示音需首次点击解锁（Web Audio 自动播放策略）
  <br>*The chime unlocks on the first click (autoplay policy)*

---

## 📄 许可证 / License

[MIT](LICENSE)
