斜杠命令用于控制正在运行的会话：切换模型、压缩上下文、启动模式、分享文字记录。它们不同于 [CLI](/docs/cli)，后者是在会话开始前或会话外从 shell 运行的。

在提示词中输入 `/` 打开命令菜单。继续输入以筛选，按 `Tab` 补全，然后按 `Enter` 运行。

```text
/rename investigate checkout timeout
/compact focus on the failing test
/mcp test github
```

在下表中，`[value]` 表示可选，`<value>` 表示必填，`a|b` 表示任选其一。在命令后输入一个空格，即可在菜单中查看其子命令。`/hotkeys` 列出键盘快捷键；没有 `/help` 命令。

## 会话

| 命令 | 功能 |
|---|---|
| `/new` | 开始一个新会话。当前会话会继续保存。 |
| `/resume [session-id\|@claude\|@codex]` | 切换到另一个会话。不带参数时，打开选择器。`@claude` 和 `@codex` 可分别从这些工具导入会话。 |
| `/rename [title]` | 重命名会话。不提供标题时，自动生成一个标题。 |
| `/pin [session-id]` | 将会话固定或取消固定在恢复列表顶部。 |
| `/unpin [session-id]` | 取消固定会话。 |
| `/delete` | 删除当前会话并开始一个新会话。 |
| `/session info` | 显示会话详情和统计信息。 |
| `/session delete` | 删除当前会话并返回选择器。 |
| `/session pin [account]` | 在此会话中为当前服务提供商使用一个已存储的账户。 |
| `/move [path]` | 将会话移至其他目录。 |
| `/wt [branch]` | 将会话移入新的 git 工作树，包括未提交的更改。别名：`/worktree`。 |
| `/add-dir <path>` | 为会话添加第二个工作区目录。 |
| `/remove-dir <path>` | 移除已添加的工作区目录。 |
| `/dirs` | 列出会话的工作区目录。 |
| `/restart` | 使用相同的启动标志重启 omp，并恢复此会话及其正在运行的子智能体。 |
| `/exit`、`/quit` | 退出 omp。`/q` 是 `/quit` 的别名。 |

参阅[会话](/docs/sessions)。

## 历史记录和分支

| 命令 | 功能 |
|---|---|
| `/tree` | 打开会话树并切换到另一个分支。 |
| `/branch` | 在新会话中回退到较早的消息，且不更改此会话。别名：`/rewind`。 |
| `/fork` | 将此会话复制到一个新会话。 |
| `/fork pane\|window\|tab` | 在新的终端窗格或窗口中打开分叉。 |
| `/retry` | 重试上一个失败的轮次。 |

参阅[会话树](/docs/session-tree)。

## 上下文和记忆

| 命令 | 功能 |
|---|---|
| `/context` | 显示上下文窗口的使用情况。 |
| `/compact [focus]` | 总结较早的历史记录以释放上下文。可选文本会告诉摘要需要保留哪些内容。 |
| `/compact soft\|remote\|snapcompact\|handoff [focus]` | 使用一种特定方法进行压缩。`snapcompact` 不接受焦点文本。 |
| `/handoff [focus]` | 在后台编写交接摘要并进行压缩。与 `/compact handoff` 相同。 |
| `/shake [elide\|images\|thinking]` | 不做总结，直接丢弃占用较多空间的内容：工具结果和大型文本块（默认）、图像或思考块。 |
| `/clear` | 清除对话上下文并保留会话。 |
| `/fresh` | 重置与服务提供商的连接状态。文字记录不会更改。 |
| `/reload` | 重新加载所有会传递给模型的内容并立即应用：提示词文件（`SYSTEM.md`、`SYSTEM_TEMPLATE.md`、`APPEND_SYSTEM.md`）、上下文文件、规则、技能、任务智能体、自定义命令、插件和 MCP 服务器连接，以及暂存的工具和设置更改。下一个请求会重新构建一次缓存提示词。如果模型的上下文已是最新状态，则会报告此情况。扩展钩子和工具仍需重启。也可在子智能体视图中使用，此时会刷新该子智能体。 |
| `/reload tree` | 运行 `/reload`，然后重新加载当前会话下所有正在运行（未停放）的子智能体，包括子智能体的子智能体。停放的子智能体恢复运行时会加载当前文件。 |
| `/extended-context [on\|off\|status]` | 开启或关闭较大的上下文窗口。 |
| `/memory view` | 显示当前添加到会话中的记忆文本。单独使用 `/memory` 也有相同效果。 |
| `/memory stats`、`/memory diagnose` | 显示记忆统计信息或运行诊断。 |
| `/memory queue`、`/memory sync` | 显示等待合并的记忆更新，或立即合并这些更新。 |
| `/memory clear` | 删除已存储的记忆。别名：`/memory reset`。 |
| `/memory enqueue` | 安排记忆维护。别名：`/memory rebuild`。 |
| `/memory mm list\|show\|refresh\|history\|seed\|delete\|reload` | 管理 Hindsight 记忆后端上的心智模型。 |
| `/local [name]` | 在编辑器中打开会话的某个 `local://` 暂存文件。不提供名称时，从列表中选择。 |

参阅[上下文和压缩](/docs/context)以及[记忆](/docs/memory)。

## 模型、速度和账户

| 命令 | 功能 |
|---|---|
| `/model` | 打开模型选择器并为角色分配模型。别名：`/models`。 |
| `/switch [model]` | 仅为此会话切换模型。接受宽松名称、`provider/id`、`@role`，以及 `:level` 后缀。 |
| `/effort [level]` | 设置此会话的思考级别：`off`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`、`persistent` 或 `auto`。 |
| `/modelpreset` | 选择要切换到的已保存模型预设。`/modelpreset list` 会打印预设列表。 |
| `/modelpreset save\|switch\|delete <name>` | 将当前角色模型和思考级别保存为预设、应用预设或删除预设。 |
| `/fast [on\|off]` | 切换快速服务（优先级层级）。 |
| `/ultrafast [on\|off]` | 在受支持的 OpenAI 系列模型上切换 Ultrafast 服务。 |
| `/slow [on\|off\|status]` | 切换慢速模式：在 OpenAI 和 Google 模型上使用 flex 层级；在 Anthropic 上，会话达到限制后仍以低优先级继续工作。 |
| `/usage` | 显示服务提供商用量和限制。 |
| `/usage reset [target]` | 使用已保存的速率限制重置额度。不指定目标时，选择一个账户。 |
| `/login [provider]` | 登录服务提供商。手动登录时，将重定向 URL 作为参数粘贴。 |
| `/logout [provider]` | 登出服务提供商。 |
| `/setup` | 打开服务提供商设置以进行登录和网页搜索。别名：`/providers`。 |

参阅[模型和角色](/docs/roles)、[速度、用量和费用](/docs/usage)以及[服务提供商](/docs/providers)。

## 模式和自主性

| 命令 | 功能 |
|---|---|
| `/plan [prompt]` | 切换计划模式：omp 会制定计划，并在更改任何内容之前等待批准。 |
| `/plan-review` | 重新打开最新计划的审查。仅限计划模式。 |
| `/goal [objective]` | 切换目标模式：omp 会持续朝着一个目标努力。 |
| `/goal set <objective>` | 设置或替换目标。 |
| `/goal show\|pause\|resume\|drop` | 检查、暂停、恢复或移除目标。 |
| `/goal budget <N\|off>` | 更改或移除目标的令牌预算。 |
| `/guided-goal [rough objective]` | 让 omp 采访你，然后设置目标模式。 |
| `/loop [count\|duration] [--while\|--until '<cmd>'] [prompt]` | 切换循环模式：每轮结束后，系统会再次发送你的下一个提示词。可设置次数或时长上限，也可设定仅在 shell 命令满足条件时继续。再次运行 `/loop` 可关闭此模式。 |
| `/autoresearch [goal\|off\|clear]` | 切换自动研究：omp 会运行基准测试、修改代码，并在循环中再次测量。 |
| `/ratchet [flow and goal]` | 为模型驱动的流程构建或复用评估，然后在无人值守的情况下根据评估改进流程。 |
| `/prewalk [into]` | 启用预先遍历：先使用当前模型制定计划，然后在首次编辑时切换到更快的模型。`into` 用于指定要切换到的模型。 |
| `/prewalk restart [from] [into]` | 返回规划模型，并再次启用切换。 |
| `/prewalk off` | 取消待处理的切换。 |
| `/vibe [prompt]` | 切换氛围模式：会话将指挥持久运行的工作会话。 |
| `/advisor [on\|off\|status]` | 切换顾问：由第二个模型审查每一轮。 |
| `/advisor configure` | 打开顾问配置编辑器。 |
| `/advisor dump [raw]` | 将顾问的文字记录复制到剪贴板。 |

请参阅[计划模式](/docs/plan)、[目标与循环](/docs/goal)、[预先遍历](/docs/prewalk)、[氛围模式](/docs/vibe)和[顾问](/docs/advisor)。

## 引导一轮

| 命令 | 功能 |
|---|---|
| `/queue <message>` | 在当前轮次结束后发送消息。 |
| `/schedule <when> <prompt>` | 稍后发送提示词。`when` 可以是一个时长（`2h30m`）、一个时钟时间（`14:05`），或表示使用限额重置时间的 `reset`。 |
| `/schedule list` | 列出已安排的提示词。单独运行 `/schedule` 也有相同效果。 |
| `/schedule cancel <id>\|all` | 取消已安排的提示词。 |
| `/btw [question]` | 提出一个旁支问题，不打断主要工作。不带问题时，浏览之前的旁支问题。 |
| `/tan <work>` | 启动一个完整的后台智能体来处理无关工作。 |
| `/force <tool-name> [prompt]` | 让下一轮使用指定工具。`/force:<tool-name>` 也可使用。 |
| `/pause` | 暂停主智能体、子智能体和顾问，直到你恢复运行。 |

请参阅[使用 omp](/docs/using)。

## 子智能体、作业和待办事项

| 命令 | 功能 |
|---|---|
| `/hub` | 打开智能体中心：查看正在运行和已完成的子智能体。别名：`/subagents`。 |
| `/agents` | 打开智能体设置：配置每个智能体的模型、预先遍历和顾问。 |
| `/jobs` | 显示后台作业。`/jobs full` 会显示完整命令行。 |
| `/jobs kill <id>\|all` | 取消后台作业。 |
| `/todo` | 显示 omp 的待办事项列表。 |
| `/todo edit` | 在编辑器中以 Markdown 格式编辑列表。 |
| `/todo append [phase] <task>` | 添加任务。 |
| `/todo start <task>` | 将任务标记为进行中。 |
| `/todo done\|drop\|rm [task\|phase]` | 完成、放弃或移除任务、阶段或所有内容。 |
| `/todo copy` | 将列表复制为 Markdown。 |
| `/todo export\|import [path]` | 将列表写入 Markdown 文件，或从文件替换列表。默认值：`TODO.md`。 |
| `/todo expand\|collapse` | 显示屏幕列表中的所有任务，或显示简短预览。 |

请参阅[子智能体](/docs/subagents)。

## 代码、git 和审查

| 命令 | 功能 |
|---|---|
| `/commit [instructions]` | 仅提交此会话及其子智能体所做的更改。 |
| `/git [revision]` | 打开 git 视图：差异、暂存和提交框。 |
| `/review` | 对本地更改、某次提交或拉取请求发起代码审查。 |
| `/annotate [last\|session\|code-review]` | 为最新回复、本会话中的消息或差异添加备注，并将其发回给 omp。也可以使用文件路径或引号括起来的文本作为目标。 |
| `/green` | 发送一个提示词，让 omp 反复处理 CI 故障，直到分支通过检查。 |
| `/cleanse [request] [--all]` | 查找项目诊断问题（例如类型错误），并使用并行子智能体修复。 |
| `/init` | 让 omp 探索代码库并为其编写 `AGENTS.md`。 |
| `/security <subcommand>` | 规划、运行并检查安全扫描。 |
| `/omfg <complaint>` | 将对反复出现的行为的抱怨转化为阻止该行为的流规则。 |

请参阅[提交与 git](/docs/commit)、[代码审查](/docs/review)、[GitHub 与 GitLab](/docs/github)、[安全扫描](/docs/security)和[流规则](/docs/ttsr)。

`/security` 子命令：`plan`、`scan`、`status`、`cancel`、`scans`、`show`、`import`、`export`、`validate`、`compare` 和 `disposition`。

## 工具和功能

| 命令 | 功能 |
|---|---|
| `/tools` | 显示 omp 当前可以使用的工具。 |
| `/browser [headless\|visible]` | 在无头和可见模式之间切换浏览器。 |
| `/computer [on\|off]` | 为此会话开启或关闭桌面控制。 |
| `/live` | 启动实时语音模式。再次运行即可停止。 |
| `/skills search <query>` | 搜索技能注册表。 |
| `/skills install <spec>... [--global]` | 从注册表安装技能。 |
| `/skills installed`、`/skills update [spec]...` | 列出或更新已安装的注册表技能。 |
| `/skills learned`、`/skills forget <name>` | 查看 omp 自行学会的技能，或删除某项技能。 |
| `/skillful [on\|off\|status]` | 为此会话开启或关闭系统提示词中的技能列表。 |
| `/text-tools [on\|off\|reset\|status]` | 危险：允许当前模型以文本形式编写工具调用来调用工具。按模型保存此设置。 |
| `/forget-approvals` | 忘记“询问并记住”批准模式记录的所有文件和文件夹批准。 |
| `/ssh add <name> --host <host>` | 保存 SSH 主机。也接受 `--user`、`--port`、`--key` 和 `--scope project\|user`。 |
| `/ssh list`、`/ssh remove <name>` | 列出或移除已保存的主机。 |

请参阅[内置工具](/docs/tools)、[Web 与浏览器](/docs/web)、[桌面控制](/docs/computer)、[语音](/docs/voice)、[技能](/docs/skills)和[工具批准](/docs/approvals)。

## MCP 服务器

| 命令 | 功能 |
|---|---|
| `/mcp list` | 列出已配置的服务器。 |
| `/mcp add <name> [--scope project\|user] [--url <url>] [-- <command...>]` | 添加服务器。不带参数时，打开设置向导。 |
| `/mcp remove <name> [--scope project\|user]` | 移除服务器。 |
| `/mcp test <name>` | 测试与服务器的连接。 |
| `/mcp enable <name>`、`/mcp disable <name>` | 开启或关闭服务器。 |
| `/mcp reconnect <name>` | 重新连接某个服务器。 |
| `/mcp reload` | 重新加载所有服务器及其工具。 |
| `/mcp reauth <name>`、`/mcp unauth <name>` | 重新登录服务器，或移除其登录信息。 |
| `/mcp resources`、`/mcp prompts` | 列出已连接服务器的资源或提示词。 |
| `/mcp notifications` | 显示通知支持情况和订阅信息。 |

请参阅[MCP 服务器](/docs/mcp)。

## 复制、导出和分享

| 命令 | 功能 |
|---|---|
| `/copy` | 从对话中选择文本或代码以进行复制。 |
| `/copy code\|cmd\|link\|local` | 复制最后一个代码块、最后一条命令、最后一个链接或会话临时文件夹的路径。 |
| `/open` | 在浏览器中打开对话中的最后一个链接。 |
| `/export [--themes] [path]` | 将会话导出为 HTML 文件。 |
| `/dump` | 将文字记录复制到剪贴板。 |
| `/dump all` | 创建一个 zip 文件，其中包含文字记录、模型请求以及每个子智能体各自的一个文件。 |
| `/dump anon` | 创建一个内容已编辑的会话 zip 文件，用于错误报告。 |
| `/share` | 通过加密链接分享会话。 |
| `/collab [start] [relay-url]` | 实时分享此会话，以便其他人加入并输入提示词。 |
| `/collab view` | 分享只读链接。 |
| `/collab status\|list\|stop` | 显示链接和参与者、列出此计算机上的共享会话，或停止分享。 |
| `/join <link>` | 加入共享会话。 |
| `/leave` | 离开共享会话。 |
| `/record` | 开始或停止将屏幕录制到文件中，之后可用 `omp play` 回放。 |

参见 [会话](/docs/sessions) 和 [协作与流式传输](/docs/collab)。

## 设置、插件和诊断

| 命令 | 功能 |
|---|---|
| `/settings` | 打开设置菜单。 |
| `/hotkeys` | 显示键盘快捷键，包括你重新映射的快捷键。 |
| `/extensions` | 打开扩展控制中心：查看已加载的内容、来源，以及用于启用或禁用项目的开关。别名：`/status`。 |
| `/plugins [list]` | 列出已安装的插件。别名：`/plugin`。 |
| `/plugins enable\|disable <plugin>` | 启用或禁用已安装的插件。 |
| `/marketplace` | 浏览并安装市场插件。 |
| `/marketplace add <source>`, `/marketplace remove <name>` | 添加或移除市场。 |
| `/marketplace list`, `/marketplace update [name]` | 列出市场或刷新其目录。 |
| `/marketplace discover [marketplace]` | 列出可用插件。 |
| `/marketplace install [--force] [name@marketplace]` | 安装插件。 |
| `/marketplace installed` | 列出已安装的市场插件。 |
| `/marketplace uninstall\|upgrade [name@marketplace]` | 移除或升级插件。 |
| `/reload keep` | 重新加载插件技能、命令、智能体、MCP 服务器和提示词文件，而不会破坏提示词缓存。模型会在下次刷新提示词时看到这些更改；`/reload` 会立即应用这些更改。扩展钩子和工具需要重启。 |
| `/stats [--port <port>] [--host <host>]` | 打开本地用量仪表板。 |
| `/trace` | 在用量仪表板中打开此会话的跟踪记录。 |
| `/changelog` | 显示最近的更改。`/changelog full` 显示全部；`/changelog last [N]` 显示最近 N 个版本。 |
| `/debug` | 打开调试菜单：日志、系统信息、终端测试和报告包。 |

参见 [设置](/docs/settings)、[插件与市场](/docs/plugins) 和 [故障排除](/docs/troubleshooting)。

## 你添加的命令

命令菜单还会列出 omp 未随附的命令：

| 类型 | 形式 | 来源 |
|---|---|---|
| 技能 | `/skill:<name> [arguments]` | 每个已加载的技能（启用技能命令时）。参见 [技能](/docs/skills)。 |
| 提示词模板 | `/<filename>` | `commands/` 文件夹中的 Markdown 文件。参见 [提示词模板与关键字](/docs/prompt-templates)。 |
| MCP 提示词 | `/<server>:<prompt>` | 已连接的 MCP 服务器发布的提示词。参见 [MCP 服务器](/docs/mcp)。 |
| 扩展命令 | `/<name>` | 扩展和插件。参见 [扩展 omp 的方式](/docs/extend)。 |

内置名称为保留名称。`/review`、`/green`、`/annotate` 和 `/init` 随 omp 一同提供，但它们是普通命令，因此你自己创建的同名命令会取代它们。

## 输入命令的快捷方式

| 设置 | 默认值 | 功能 |
|---|---|---|
| `input.bareExitOnEmptySession` | `true` | 在第一条消息前准确输入 `exit`、`quit` 或 `q`，即可退出 omp。 |
| `input.bareSlashCommands` | `false` | 输入不带 `/` 的命令名称，例如 `model` 或 `compact`，即可运行该命令。 |

## 会话共享期间

共享会话中的访客只能运行 `/dump`、`/export`、`/copy`、`/open`、`/hotkeys`、`/settings`、`/leave`、`/collab`、`/exit` 和 `/quit`。所有其他命令都归主机所有。

## 相关内容

- [CLI 参考](/docs/cli)：从 shell 运行的命令和标志
- [按键绑定](/docs/keybindings)：执行相同操作的快捷键
- [提示词模板与关键字](/docs/prompt-templates)：编写你自己的斜杠命令
- [使用 omp](/docs/using)：提示词和文字记录的工作方式
