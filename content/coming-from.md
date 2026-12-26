如果你的仓库中已有为其他编程智能体编写的指令、技能、命令或 MCP 配置，omp 会自动加载项目级文件，因此你无需重写这些文件就能试用 omp。

## omp 原生读取的内容

omp 读取 Claude Code、Codex 和 OpenCode 的**项目级**配置，以及共享的 `.agent/` 和 `.agents/` 目录。它**不会**读取其他智能体在主目录下的文件夹（`~/.claude`、`~/.codex`、`~/.config/opencode` 或 `~/.pi`）。omp 的用户级配置位于 `~/.omp/agent`（使用配置档案时为 `~/.omp/profiles/<name>/agent`）以及 `~/.agent` / `~/.agents`。

| 来源 | omp 读取的项目文件 | 范围和说明 |
|---|---|---|
| **Claude Code** | `CLAUDE.md`（项目根目录及其上级目录，直至仓库根目录）、`<cwd>/.claude/CLAUDE.md`、`.claude/skills/*/SKILL.md`（逐级向上查找，直至仓库根目录）、`.claude/commands/*.md`、`.claude/.mcp.json` / `.claude/mcp.json`、根目录下的 `.mcp.json` | `@path` 导入在 `CLAUDE.md` 内递归展开（最多 5 层）。`.claude/commands/dir/name.md` 下的嵌套命令也会注册为 `dir:name`。Claude 格式的 `.claude-plugin/` 包通过 omp 的市场安装或通过 `--plugin-dir` 传入时会被加载。 |
| **OpenAI Codex** | `AGENTS.md`（项目根目录及其上级目录，直至仓库根目录）、`<cwd>/.codex/config.toml`（`[mcp_servers.*]` 节）、`<cwd>/.codex/skills/` | 仅从 `.codex/config.toml` 中读取 `[mcp_servers.*]`；其他 Codex 设置会被忽略。 |
| **OpenCode** | 项目根目录和 `.opencode/` 中的 `opencode.json` 和 `opencode.jsonc`（`mcp` 服务器）、`.opencode/skills/`、`.opencode/commands/` | 支持在 MCP 配置中使用 OpenCode 的 `{env:VAR}` 和 `{file:path}` 替换，也支持扁平的 `mcp` 和嵌套的 `mcp.servers` 两种布局。 |
| **共享 `.agent/` 和 `.agents/`** | `AGENTS.md`、`SYSTEM.md`、`skills/`、`rules/`、`prompts/`、`commands/` | 在用户级（`~/.agent`、`~/.agents`）和项目级（从 `cwd` 逐级向上查找，直至仓库根目录）均会读取。 |
| **pi (pi-mono)** | omp 的原生路径是 `.omp/` 和 `~/.omp/agent`，而不是 `.pi/` 或 `~/.pi` | 在 `package.json` 中包含 `"pi"` 字段的扩展包，放在 `.omp/extensions` 或 `~/.omp/agent/extensions` 中时仍会加载。`PI_CONFIG_DIR` 和 `PI_CODING_AGENT_DIR` 仍可更改 omp 用户配置根目录的位置。 |

要同时加载被 Git 忽略的本地文件（如 `AGENTS.local.md` 或 `CLAUDE.local.md`），请在 `~/.omp/agent/config.yml` 中将这些文件名添加到 `contextFiles.extra`，或通过 `/settings` → **Context** → **Extra Context Files** 添加。

## 首次启动时的迁移提示

如果你以前运行 omp 时为其他工具（Claude Code、Codex、OpenCode、Cursor、Windsurf 或 GitHub Copilot）启用了主目录发现功能，那么下次交互式启动时，omp 会检测你从各工具的主目录继承了哪些内容——上下文文件、技能、命令、提示词、规则和 MCP 服务器——并逐一询问如何处理：

- **保留（使用符号链接）：** 在 `~/.omp/agent` 中为每个文件创建符号链接，并将 MCP 服务器条目复制到 `~/.omp/agent/mcp.json`。
- **保留（使用副本）：** 将每个文件和 MCP 服务器条目复制到 `~/.omp/agent`。
- **不保留：** 不改动文件，也不再询问。

从未启用过其他工具的主目录服务提供商的 omp 新用户不会看到此提示。要手动迁移其他智能体的个人文件：

- 将个人指令复制或以符号链接方式放入 `~/.omp/agent/AGENTS.md`（或放入 `~/.agents/AGENTS.md` 以便在多个智能体之间共享）。
- 将个人技能复制或以符号链接方式放入 `~/.omp/agent/skills/`（或 `~/.agents/skills/`）。
- 将个人 MCP 服务器添加到 `~/.omp/agent/mcp.json`。

### 导入以往会话

你可以直接从 Claude Code 或 Codex 导入对话：

```sh
# Open the Claude Code or Codex session picker on launch
omp --from-claude
omp --from-codex
```

与 `omp --resume` 一样，选择器会列出当前文件夹中记录的会话；按 Tab 可查看所有项目的会话。导入的对话使用 omp 自己的工具：命令、文件读取和编辑、搜索及计划等操作会显示为 omp 的 `bash`、`read`、`edit`、`grep`、`todo` 等工具，因此模型可以使用现有工具从上次中断的地方继续。

也可以在现有的 omp 会话中导入：

```text
/resume @claude
/resume @codex
```

## 命令与概念对照表

| 任务 | Claude Code | Codex | OpenCode | omp |
|---|---|---|---|---|
| 项目指令 | `CLAUDE.md` | `AGENTS.md` | `AGENTS.md` | `.omp/AGENTS.md`（也读取 `AGENTS.md`、`CLAUDE.md`） |
| 始终强制执行的规则 | `CLAUDE.md` | `AGENTS.md` | `AGENTS.md` | `.omp/RULES.md` 和[流规则](/docs/ttsr) |
| 登录 | `/login` | `codex login` | `/connect` | `/login` 或 `omp login` |
| 切换模型 | `/model` | `/model` | `/models` | `/model`（默认）或 `/switch`（当前会话） |
| 推理力度 | Effort toggle | Reasoning effort | Variants | `/effort` 或 `Shift+Tab` |
| 编辑前先制定计划 | Plan mode（`Shift+Tab`） | Plan mode | Plan agent（`Tab`） | `/plan` 或 `Alt+Shift+P` |
| 压缩上下文 | `/compact` | `/compact` | `/compact` | `/compact` 或 `/handoff` |
| 重新开始 | `/clear` | `/new` | `/new` | `/new`（新会话）或 `/clear`（在当前会话中重置上下文） |
| 恢复会话 | `claude --resume` / `-c` | `codex resume` | `opencode -c` | `omp --resume`（`-r`） / `omp --continue`（`-c`） / `/resume` |
| 回退或创建分支 | `/rewind`（`Esc Esc`） | Fork / undo | `/undo` | `/tree` 和 `/fork` |
| 快速插问 | — | — | — | `/btw`（或使用 `?` 前缀）和 `/tan` |
| 无头模式 / 脚本运行 | `claude -p` | `codex exec` | `opencode run` | `omp -p` |
| 审批设置 | Permission modes | Approval policy | Permissions | `tools.approvalMode`（`/settings` → **Approvals**） |
| MCP 配置 | `.mcp.json` | `.codex/config.toml` | `opencode.json` | `.omp/mcp.json` / `~/.omp/agent/mcp.json`（以及上文列出的项目文件） |

## 不会沿用的内容

- **其他工具的主目录配置：** 不会自动读取 `~/.claude`、`~/.codex`、`~/.config/opencode` 和 `~/.pi`，也不会自动读取 Cursor、Windsurf、Copilot、Gemini CLI 或 Cline 的目录。
- **工具专用设置文件：** 不会导入 `~/.claude/settings.json`、`.claude/settings.local.json`、`config.toml` 中的 Codex 模型和沙箱配置键，以及 `opencode.json` 中的 OpenCode 主题、快捷键或智能体定义。请在 `/settings` 或 `~/.omp/agent/config.yml` 中进行相应配置。
- **登录令牌和凭据：** 服务提供商的登录凭据存储在 omp 自己的凭据数据库中。请使用 `/login` 登录，或导出你的服务提供商 API 密钥。
- **`settings.json` 中的 Claude Code 权限规则和 shell 钩子：** 使用[工具审批](/docs/approvals)（包括 `toolInterceptor` 和 `tools.restrictedFolders`）重新设置工具限制，并参照[编写扩展](/docs/extension-authoring)重新创建生命周期钩子。
- **pi `.pi/` 路径和旧版渲染器扩展：** 将 `.pi/extensions` 移至 `.omp/extensions`（或 `~/.omp/agent/extensions`）。直接自定义编辑器或渲染行为的旧版 pi 扩展需要更新，以使用 omp 当前的[扩展 API](/docs/extension-authoring)。

## 相关内容

- [上下文文件](/docs/context-files)：发现顺序、`RULES.md`、`@` 导入和 `contextFiles.extra`。
- [会话](/docs/sessions)：跨项目恢复会话，以及固定、重命名、移动和导入会话。
- [工具审批](/docs/approvals)：设置审批模式、受限文件夹和拦截器规则。
- [扩展 omp 的方式](/docs/extend)：将钩子、技能、命令和 MCP 服务器映射到 omp 中的对应功能。
