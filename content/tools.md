工具是 omp 可以执行的一项操作：读取文件、运行命令、搜索网页、启动子智能体。你不需要亲自调用工具。你描述想要的结果，omp 会选择工具。

本页介绍随 omp 一同提供的工具。MCP 服务器、扩展和插件会添加更多工具；请参阅[扩展 omp 的方式](/docs/extend)。

## 查看当前启用的工具

在会话中运行：

```text
/tools
```

此命令会列出 omp 目前可以使用的工具。列表取决于你的设置、启动标志、已安装的程序和已连接的 MCP 服务器。

## 启用或关闭工具

| 你想要 | 操作 |
|---|---|
| 永久更改某个工具 | 打开 `/settings`，前往 **工具**，并使用 **可用工具** 下方的开关。也可以设置下表中的键：`omp config set github.enabled true`。 |
| 限制某个会话只能使用少数工具 | 使用 `omp --tools read,grep,glob` 启动。设置中已关闭的工具仍会保持关闭。 |
| 仅使用内置工具运行 | 添加 `--no-tools`。只会加载 `--tools` 中列出的工具：不会加载 MCP 服务器、语言服务器、扩展、自定义工具或记忆。 |
| 保留某个工具，但要求先征求许可 | 将 `tools.approval.<tool>` 设为 `prompt`，或将 `deny` 设为阻止。请参阅[工具审批](/docs/approvals)。 |

启用工具不会跳过审批。omp 是否会在使用工具前征求许可，是由另一个设置 `tools.approvalMode` 控制的。

## 文件和搜索

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `read` | 读取文件、目录、网页、PDF 和 Office 文档、归档文件、图像及 SQLite 数据库。 | 开启 | 始终可用。`fetch.enabled` 控制是否读取 URL（开启）。 |
| `glob` | 按名称模式查找文件。 | 开启 | `glob.enabled` |
| `grep` | 使用正则表达式搜索文件内容。 | 开启 | `grep.enabled` |
| `find` | 用通俗语言描述代码的作用，以此查找代码。 | 自动 | `find.enabled`：`auto`、`on` 或 `off`。有合适的裁判模型时，`auto` 会启用它。 |
| `ast_grep` | 按语法结构而非文本搜索代码。 | 关闭 | `astGrep.enabled` |

请参阅[文件和 Shell](/docs/files)。

## 编辑

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `edit` | 就地修改现有文件。 | 开启 | `edit.mode: none` 会移除它。 |
| `write` | 创建或覆盖文件。 | 开启 | 始终可用。 |
| `ast_edit` | 按语法模式重写多个文件中的代码。 | 开启 | `astEdit.enabled` |

请参阅[编辑代码](/docs/editing)。

## 运行代码

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `bash` | 运行 Shell 命令：构建、测试、git 和一次性程序。 | 开启 | `bash.enabled` |
| `eval` | 在多次调用之间保留状态的内核中运行 Python 或 JavaScript。 | 开启 | `eval.py` 和 `eval.js` |
| `lsp` | 向语言服务器查询定义、引用、诊断信息和重命名。 | 开启 | `lsp.enabled`，或在单次运行中使用 `--no-lsp` |
| `debug` | 在调试器下运行程序：设置断点、单步执行和查看变量。 | 开启 | `debug.enabled` |

请参阅[文件和 Shell](/docs/files)以及[代码智能与调试](/docs/code-intelligence)。

### `eval` 中的功能

有三项功能不是独立工具。omp 通过 `eval` 使用它们，因此需要启用 `eval`。

| 功能 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| 浏览器 | 在真实浏览器中打开页面、点击、填写表单和截取屏幕截图。 | 开启 | `browser.enabled` |
| 桌面控制 | 查看屏幕，并通过鼠标和键盘操作应用。 | 关闭 | `computer.enabled`，或在单个会话中使用 `/computer` |
| 二进制分析 | 通过 IDA、Ghidra 或 Binary Ninja 检查编译后的程序。 | 自动 | `disassembler.backend`：`auto`、`ghidra`、`ida`、`binja` 或 `none` |

请参阅[Web 和浏览器](/docs/web)以及[桌面控制](/docs/computer)。

## Web

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `web_search` | 搜索网页并返回包含来源的结果。 | 开启 | `web_search.enabled` |

读取已知 URL 属于 `read` 的功能。请参阅[Web 和浏览器](/docs/web)。

## 委派和后台任务

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `task` | 启动并行工作的子智能体，并接收它们的报告。 | 开启 | `task.maxRecursionDepth`（默认 `1`）：主会话可以启动子智能体；子智能体不能再启动自己的子智能体。 |
| `wait` | 等待作业结果或消息。如果等待窗口结束，则显示运行中作业新产生的完整输出行。 | 开启 | — |
| `todo` | 为多步骤工作保留一个可见的任务列表。 | 开启 | `todo.enabled` |
| `ask` | 无法独自决定时，通过选项向你提问。仅限交互式会话。 | 开启 | `ask.enabled` |

请参阅[子智能体](/docs/subagents)。

## GitHub 和 GitLab

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `github` | 查看仓库和文件，搜索议题、拉取请求和代码，创建、更新、检出并推送拉取请求，以及监视 Actions 运行。使用 `gh` 命令行工具。 | 关闭 | `github.enabled` |
| `gitlab` | 读取和操作项目、议题、合并请求及流水线。使用 `glab` 命令行工具。 | 关闭 | `gitlab.enabled` |

请参阅[GitHub 和 GitLab](/docs/github)。

## 上下文

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `checkpoint` | 在探索性工作开始前标记对话中的一个位置。 | 关闭 | `checkpoint.enabled` |
| `rewind` | 将对话恢复到某个检查点，并只保留此后发生情况的简短报告。不会撤销文件更改。 | 关闭 | `checkpoint.enabled` |
| `context_notes` | 读取或替换会话的持久笔记。实验性功能。 | 关闭 | `compaction.experimentalContextManagement` |
| `new_context` | 在当前轮次结束后请求一个全新的上下文窗口。实验性功能。 | 关闭 | `compaction.experimentalContextManagement` |

请参阅[上下文和压缩](/docs/context)。

## 记忆和学习

在通过 `memory.backend` 选择后端之前，记忆处于关闭状态。

| 工具 | omp 可以用它做什么 | 可用条件 |
|---|---|---|
| `recall` | 搜索长期记忆。 | `memory.backend` 为 `hindsight` 或 `mnemopi` 时 |
| `retain` | 在长期记忆中存储事实。 | `memory.backend` 为 `hindsight` 或 `mnemopi` 时 |
| `reflect` | 根据记忆中的内容回答问题。 | `memory.backend` 为 `hindsight` 或 `mnemopi` 时 |
| `memory_edit` | 编辑或删除已存储的记忆。 | `memory.backend` 为 `mnemopi` 时 |
| `learn` | 保存可重复使用的经验。 | `autolearn.enabled` 已开启且 `memory.backend` 为 `local`、`hindsight` 或 `mnemopi` 时 |
| `manage_skill` | 创建、更新或删除由 omp 自行维护的技能。 | `autolearn.enabled` 已开启时 |

请参阅[记忆](/docs/memory)和[技能](/docs/skills)。

## 安全和媒体

| 工具 | omp 可以用它做什么 | 默认状态 | 设置 |
|---|---|---|---|
| `security_scan` | 对项目运行安全扫描。 | 关闭 | `security.enabled` |
| `generate_image` | 根据描述创建或编辑图像。 | 关闭 | `generate_image.enabled` |
| `tts` | 将文本转换为语音音频文件。 | 关闭 | `speechgen.enabled` |

请参阅[安全扫描](/docs/security)和[语音](/docs/voice)。

## 作为命令运行的工具

启用 `tools.commands` 时（默认启用），omp 会让最常用的工具保持加载，并通过 shell 命令运行不常用的工具。这样可以减少每次请求占用的上下文。改变的只是工具的调用方式，而不是哪些操作获准执行：审批规则照常适用。

这意味着：

- `github` 或 `debug` 等不常用的工具会在会话记录中显示为 shell 命令。
- 这些工具需要启用 `bash`。关闭 `bash` 时，omp 会按常规方式加载它们。

将 `tools.commands` 设为 `false`，即可直接加载所有已启用的工具。

## 添加更多工具

| 来源 | 工作方式 |
|---|---|
| MCP 服务器 | 接入的服务器会添加自己的工具。参见 [MCP 服务器](/docs/mcp)。 |
| 扩展和插件 | 你安装的代码可以注册工具。参见 [插件与市场](/docs/plugins)和[编写扩展](/docs/extension-authoring)。 |
| SDK、RPC 和编辑器 | 宿主应用程序可以为自己的会话提供工具。参见 [SDK](/docs/sdk)。 |

## 排查工具缺失问题

| 现象 | 解决方法 |
|---|---|
| `/tools` 中没有某个工具 | 在上方的表格中查看该工具对应的设置。确认启动时没有使用 `--tools` 或 `--no-tools`。 |
| 缺少 `find` | 当 `find.enabled` 设为 `auto` 时，只有在有合适的评判模型可用时，它才会出现。将 `find.enabled` 设为 `on`，即可始终启用它，无论 `judge` 角色使用哪个模型。参见[模型与角色](/docs/roles)。 |
| `github` 或 `gitlab` 运行失败 | 请先安装并登录 `gh` 或 `glab`。 |
| `lsp` 或 `debug` 对某种语言不起作用 | 未安装该语言的语言服务器或调试适配器。参见[代码智能与调试](/docs/code-intelligence)。 |
| 子智能体无法启动其他子智能体 | 这是默认行为。调高 `task.maxRecursionDepth`。 |
| 缺少记忆工具 | 设置 `memory.backend`。参见[记忆](/docs/memory)。 |
| omp 在每次调用工具前都询问是否批准 | 这是由审批模式决定的，与工具开关无关。参见[工具审批](/docs/approvals)。 |

## 相关内容

- [工具审批](/docs/approvals)：选择哪些工具可直接运行，哪些需要先征求批准
- [设置](/docs/settings)：本页所列设置键的位置
- [扩展 omp 的方式](/docs/extend)：添加你自己的工具
- [omp 的工作原理](/docs/how-it-works)：工具在一个轮次中如何发挥作用
