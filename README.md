# dsh-reminder

DeepSeek Harness 跨窗口提醒插件（Codex/WorkBuddy 风格）：当你在**其他窗口**工作时，任务**需要你许可**或任务**完成**时，在屏幕右下角弹出桌面通知；点击通知回到 DSH 界面并打开对应会话，3-5 秒自动消失。**任何窗口状态下都弹**（用户定稿：前台也弹，作为完成确认信号）。

> 本仓库是**开源主体**（npm 包根）。host 侧注册设置与自有设置远程通道，客户端订阅 DSH 会话流并弹系统通知。**自带轻柔双音提示音，无系统默认音。**

## 功能

| 通知 | 触发 | 内容与行为 |
|---|---|---|
| 🟢 任务完成 | 会话出现新的 turn/end 且无错误（后台会话另有 completed 边沿兜底） | 标题「任务完成」+ 正文「会话名 · 耗时 Xm Ys」+ 绿色对勾图标；3-5s 自动消失 |
| 🟡 等待你的许可 | 会话列表 pendingInteraction='approval'（源自 approval/requested） | 标题「等待你的许可」+ 工具名 + 琥珀感叹号图标；3-5s 自动消失 |

- **点击跳转**：点通知聚焦浏览器并打开对应会话（审批场景直接看到审批框）
- **提示音**：D4→A4 双音 + 低八度垫音（Web Audio 合成，首次点击解锁；未解锁静默）
- **去重**：同一 (会话, 回合) / 同一审批 id 只弹一次
- **设置页**（DSH 设置 →「提醒」）：桌面通知权限（一键开启并测试）/ 审批开关 / 完成开关 / 停留时长 3-5s / 失败提醒（预留）
- 不替用户审批、不改 DSH 核心行为（只读事件流）

## 当前状态

- [x] M0：项目骨架 + PRD（v0.1.0 文档版）
- [x] M1：host 插件（settings 注册 + Typert Remote + 包清单 + 构建）
- [x] M2：客户端（跨窗口通知 + 事件检测 + 前台克制 + 图标/音效 + 设置页）
- [x] M3：构建产物 + 安装（profile 注册，经用户授权）
- [ ] M4：本机验收（AC1~AC8 实测留痕）+ 发布准备（弹窗已实测出现，其余收尾中）

## 架构

| 半边 | 职责 | 关键依赖 |
|---|---|---|
| host（src/） | 注册 reminder 设置命名空间 + Typert Remote（reminder/getSettings·updateSettings，zod 严格 codec + 清单）；不做事件中转 | @deepseek-ai/dsh-settings / dsh-typert-protocol / dsh-typert-registry |
| client（src/client/） | 自有 Remote 读/写设置（插件命名空间不在 Web 设置 API 白名单内）；订阅 ctx.sessions.list 与当前会话 conversation 快照做事件检测；前台克制 + Notification 弹窗 + Web Audio 音效；settings.section 设置页 | dsh-client-runtime / dsh-client-ui-slots / dsh-client-locale |

### 事件驱动模型（客户端 SDK 面）

| DSH 信号 | 通知行为 |
|---|---|
| conversation 快照新 turn/end（无 agent error） | 「任务完成」通知（含 turnTimings 耗时） |
| 会话列表 completed 边沿（后台会话） | 「任务完成」通知（无耗时） |
| 会话列表 pendingInteraction='approval' + conversation pending 明细 | 「等待你的许可」通知（含工具名） |

## 目录

| 目录 | 内容 |
|---|---|
| docs/ | PRD（v0.2 跨窗口通知版） |
| src/ | host 插件源码（Cordis：settings + Remote + typert 清单 + wire 契约） |
| src/client/ | 客户端（事件检测、通知封装、音效、设置页、locales、样式） |
| tests/unit/ | 测试（node:test：检测判定 10 例 + 冒烟 2 例 + 通知接线 4 例） |
| 根目录 | package.json / dsh.plugin.json / cordis.patch.yml / build.mjs（产物 lib/、lib-testing/ 不提交） |

## 开发

    pnpm install        # 提供 esbuild/typescript/@types 与 @deepseek-ai/* 类型
    pnpm run typecheck  # tsc --noEmit
    pnpm test           # node tests/unit/*.test.cjs（检测判定/冒烟/通知接线）
    pnpm run build      # esbuild 三段构建 + tsc 声明产物

- 构建产物：lib/index.js（host ESM）、lib/client.js（客户端单文件 CJS，window.__ModuleLoader__.load 工厂握手）、lib/types/（.d.ts）、lib-testing/（测试用，不入 npm 包）
- 离线约束：本机开发不引入新依赖；@deepseek-ai/* 类型与本机 esbuild/typescript 由工作区 03_local/codes 提供（junction + 本地副本，不进入 git）
- 已知约束：Chrome 页面通知不允许 actions 按钮（ServiceWorker 持久通知才支持）；Web Audio 需用户手势解锁

## 安装

见工作区 03_local/codes/install.ps1（M3；写入本机 ~/.dsh/profiles/web/，需用户单独授权，安装后重启 DSH web 进程并刷新页面；客户端包改动热生效，无需重启）。

## 版本

见 [CHANGELOG.md](CHANGELOG.md)。版本以 git tag 标记，工作区始终为最新版。