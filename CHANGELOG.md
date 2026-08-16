# Changelog

本项目版本以 git tag 标记，工作区始终为最新版。

## v0.2.0（2026-08-16）— 跨窗口通知重构（用户需求重定义）

- 重构：客户端由「页面内卡片栈」改为「跨窗口系统通知」（Codex/WorkBuddy 风格）——DSH 非前台时任务完成/需审批弹 Notification，点击回 DSH 并打开会话，3-5 秒自动消失，前台不弹
- 删除：popup.tsx 卡片组件与 CardQueue 队列（含 shell.overlay 槽位注册）；保留 diff 判定与格式化纯逻辑
- 新增：notify.ts（前台判定 hasFocus+visibilityState / Notification 封装 / 时长钳制 3-5s / SVG 图标：完成绿勾·审批琥珀感叹·测试青铃 / Web Audio 双音 D4→A4+低八度垫音，首次手势解锁）
- 修复（实测驱动）：Chrome 页面通知不允许 actions 按钮 → 移除「忽略」按钮（自动消失 + 悬停系统 ×）；音频解锁监听被权限状态误门控 → 改为任意首次手势解锁；完成判定由「运行→空闲边沿」改为「每个新回合结束」（目标自动续轮场景下也能触发）
- 新增：设置页「开启并测试通知」按钮（授权即发测试通知，授权后可重复点击测试）；权限状态实时行
- 定稿（用户实测）：删除「前台克制」——任何窗口状态都弹（用户认为前台也弹不错，保留为完成确认信号）
- 修复（用户实测）：多会话切换场景两个 bug——① 切走后后台会话完成「有几率不弹」→ 增加 running→idle 兜底通道（与平台 completed 标记并存，时间窗去重，新周期可再弹）；② 切回会话时历史回合被补弹 → 挂载期间 openState='loading' 的历史回合全部进基线，窗口 open 后才开始检测新回合
- 测试：16 项全绿（检测判定 10 + 冒烟 2 + 通知接线 4）；客户端包由运行中服务器按 no-cache 热提供（无需重启）

## v0.1.0（进行中）— M1+M2 插件实现

- 新增：host 插件（src/index.ts / src/settings.ts）——注册 reminder 设置命名空间（schemastery schema，applies: 'live'，6 个设置项）
- 新增：客户端（src/client/）——审批琥珀卡 + 完成绿卡弹窗栈（注册于 shell.overlay 帧级浮动层，click-through + 卡片自启指针事件）、CardQueue 队列（去重/上限/禁用门控）、倒计时与悬停暂停、HUD 玻璃拟态样式（PRD §6 视觉规范）、reduced-motion 降级
- 新增：设置面板（settings.section 槽位「提醒」页）：两类提醒开关、完成卡停留时长（3–30s）、审批卡可关闭、最大堆叠（1–10）、失败提醒（v0.2 预留）
- 新增：包清单（package.json dsh.client / dsh.plugin.json / cordis.patch.yml）、esbuild 三段构建 + tsc 声明产物（build.mjs）、tsconfig
- 新增：单元测试 tests/unit/controller.test.cjs（node:test，23 例：边沿判定/队列去重/上限/格式化/设置归一化）
- 新增：本地工具链 03_local/codes（离线复用 esbuild/typescript/@types + @deepseek-ai junction）与安装脚本 install.ps1（M3 用）
- 事件模型落地：审批经会话列表 pendingInteraction + conversation pending 明细；完成经列表 completed 边沿（后台会话）与当前会话 conversation 运行→空闲 + 新回合结束（含耗时）
- 修正：设置通道改为插件自有 Typert Remote（Web 设置 API 有命名空间白名单，插件命名空间默认不暴露——与 dsh-at-file 同款方案）；新增 wire.ts（zod 严格 codec）、runtime.ts（@Remote 服务）、typert.ts（host 清单）、client/remote.ts（客户端挂载）；隔离实例 + 真实网关端到端验证通过（getSettings/updateSettings/持久化回读）
- 修正：测试构建产物移至包外 lib-testing/（npm 发布包不含测试产物，tarball 65.3 kB / 18 文件，npm pack 预检通过）
- 新增：客户端接线集成测试 client-wiring.test.cjs（真实 apply 全流程：审批卡生命周期/回合完成/门控/跳转）

## v0.1.0（2026-08-15）— 文档骨架

- 新增：工作区四段式目录结构（00_index / 01_content / 02_process / 03_local / 04_test）
- 新增：产品需求文档 `docs/PRD.md`（定位、功能需求、视觉规范、技术方案、验收标准、里程碑）
- 新增：包根 README、工作区总目录 README、MIT LICENSE、.gitignore
- 新增：社区调研归档 `02_process/research/2026-08-15_社区调研与竞品分析.md`
- 决策记录：命名定为 dsh-reminder（弃用 dsh-alert / dsh-herald / dsh-fengling 等）；**无音效**（惊吓用户风险）；纯弹窗、科技感/现代/有用的视觉定位