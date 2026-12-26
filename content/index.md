omp 是一款终端编程智能体，可直接在你的代码库中运行。用通俗语言描述你想要的结果，omp 就会搜索代码库、编辑文件、运行 shell 命令、查询语言服务器、操控调试器，并在本地可恢复的会话中验证更改。

## 一条命令安装

在 macOS 或 Linux 上：

```sh
curl -fsSL https://omp.sh/install | sh
```

在 Windows（PowerShell）上：

```powershell
irm https://omp.sh/install.ps1 | iex
```

在项目文件夹中运行 `omp` 以登录、选择默认模型并开始你的第一个会话。有关 Homebrew、Bun、Nix、mise 和更新的信息，请参阅[安装与更新](/docs/install)；也可以按照[快速入门](/docs/quickstart)完成首次任务的引导。

## 查找所需内容

| 你想要 | 从这里开始 |
|---|---|
| 安装、更新或了解 omp 的组成方式 | [安装与更新](/docs/install)、[快速入门](/docs/quickstart)、[omp 的工作原理](/docs/how-it-works)、[从其他智能体迁移](/docs/coming-from)、[最佳实践](/docs/best-practices) |
| 引导轮次、规划更改、运行自主循环、使用 Tern 或通过语音交流 | [使用 omp](/docs/using)、[规划模式](/docs/plan)、[目标与循环](/docs/goal)、[Tern](/docs/tern)、[语音](/docs/voice) |
| 恢复、分支、分叉、压缩会话，或在会话之间保留记忆 | [会话](/docs/sessions)、[会话树](/docs/session-tree)、[上下文与压缩](/docs/context)、[记忆](/docs/memory) |
| 连接账户、分配模型角色、调整速度或运行本地模型 | [服务提供商](/docs/providers)、[模型与角色](/docs/roles)、[速度、用量与费用](/docs/usage)、[自定义与本地模型](/docs/custom-models)、[预走](/docs/prewalk) |
| 读取、编辑、调试、浏览、审查代码、提交，或使用 GitHub 和 GitLab | [文件与 shell](/docs/files)、[编辑代码](/docs/editing)、[代码智能与调试](/docs/code-intelligence)、[Web 与浏览器](/docs/web)、[桌面控制](/docs/computer)、[代码审查](/docs/review)、[提交与 git](/docs/commit)、[GitHub 与 GitLab](/docs/github) |
| 委派给并行子智能体、添加审查模型或共享实时会话 | [子智能体](/docs/subagents)、[顾问](/docs/advisor)、[氛围模式](/docs/vibe)、[协作与流式传输](/docs/collab) |
| 控制审批、机密信息脱敏、数据流和安全扫描 | [工具审批](/docs/approvals)、[哪些内容会离开你的设备](/docs/privacy)、[凭据与机密信息](/docs/secrets)、[安全扫描](/docs/security) |
| 配置设置、项目指令、技能、模板、流规则、MCP、插件或主题 | [设置](/docs/settings)、[扩展 omp 的方式](/docs/extend)、[上下文文件](/docs/context-files)、[技能](/docs/skills)、[提示词模板与关键词](/docs/prompt-templates)、[流规则](/docs/ttsr)、[MCP 服务器](/docs/mcp)、[插件与市场](/docs/plugins)、[主题与状态栏](/docs/themes) |
| 编写扩展、自定义子智能体、MCP 服务器、CI 脚本、SDK 应用或编辑器集成 | [编写扩展](/docs/extension-authoring)、[编写子智能体](/docs/subagent-authoring)、[编写 MCP 服务器](/docs/mcp-authoring)、[无头与 CI](/docs/headless)、[SDK](/docs/sdk)、[RPC](/docs/rpc)、[编辑器（ACP）](/docs/acp) |
| 查询标志、斜杠命令、快捷键、环境变量、工具、会话文件或修复方法 | [CLI 参考](/docs/cli)、[斜杠命令](/docs/slash)、[按键绑定](/docs/keybindings)、[环境变量](/docs/env)、[内置工具](/docs/tools)、[会话格式](/docs/session-format)、[故障排除](/docs/troubleshooting) |

## omp 的独特之处

- **内置 IDE 功能：** 除了读取文件、搜索、编辑和执行 shell 命令，omp 还通过 LSP 查询语言服务器、通过 DAP 附加调试器（`lldb-dap`、`dlv`、`debugpy` 等），运行可直接调用智能体工具的持久化 Python 和 JavaScript `eval` 单元格，并控制浏览器或桌面应用。
- **服务提供商自由选择与模型角色：** 连接订阅账户、API 密钥、网关或本地模型，然后为默认、快速（`smol`）、深度推理（`slow`）、规划（`plan`）、子智能体（`task`）、提交（`commit`）和实时审查（`advisor`）等角色分配不同模型。
- **树形结构、可恢复的会话：** 每个轮次都会保存在本地。可跨项目恢复会话，使用 `/tree` 回退或创建分支，分叉到新的终端窗格或隔离的工作树（`/wt`），压缩较长的历史记录，或将工作整洁地交接给新会话。
- **并行子智能体与实时监督：** 将独立工作拆分给进程内子智能体，在 Agent Hub（`Alt+A`）中监控并引导它们，通过[顾问](/docs/advisor)附加第二个审查模型，或使用 `/collab` 与队友共享实时会话。
- **感知 Git 的审查与选择性提交：** 在 `/git` 中检查差异并暂存代码块，使用 `/review` 审查本地更改或 GitHub PR 和 GitLab MR，并使用 `/commit` 仅提交 omp 及其子智能体所做的编辑。
- **按需规则与深度扩展能力：** 休眠的[流规则](/docs/ttsr)仅在模型偏离时才会中断并纠正其流式输出。通过项目上下文文件、技能、Jinja 提示词模板、MCP 服务器、插件、TypeScript 扩展以及在 [Tern](/docs/tern) 中的原生界面集成来扩展 omp。

## 相关内容

- [安装与更新](/docs/install)：所有安装方式、自动更新设置和终端要求。
- [快速入门](/docs/quickstart)：安装 omp、登录并完成第一个编码任务。
- [omp 的工作原理](/docs/how-it-works)：一页了解完整的思维模型。
- [从其他智能体迁移](/docs/coming-from)：了解 omp 会从 Claude Code、Codex、OpenCode 和 pi 读取哪些内容。
